package com.koupreng.backend.payment.application;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.koupreng.backend.payment.infrastructure.PaymentExpirationWorker;
import com.koupreng.backend.subscription.api.dto.TelegramDetectSubscriptionPaymentRequest;
import com.koupreng.backend.subscription.application.SubscriptionService;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.MockMvcPrint;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {"app.payment.hosted.enabled=true",
    "app.payment.subscription-payway-telegram-auto-settle-enabled=false",
    "app.payment.telegram-group-ids=-1001", "app.payment.telegram-payment-bot-ids=42"})
@ActiveProfiles("test")
@AutoConfigureMockMvc(print = MockMvcPrint.NONE)
@EnabledIfEnvironmentVariable(named = "RUN_FLYWAY_INTEGRATION", matches = "true")
class KouprengPayMySqlTests {
    private static final String CHECKOUT = "/api/v1/payments/checkout";
    private final ObjectMapper json = new ObjectMapper();

    @Autowired private MockMvc http;
    @Autowired private JdbcTemplate db;
    @Autowired private PasswordEncoder encoder;
    @Autowired private PaymentExpirationWorker expiration;
    @Autowired private SubscriptionService subscriptions;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry settings) {
        settings.add("spring.datasource.url", () -> System.getenv("FLYWAY_TEST_DB_URL"));
        settings.add("spring.datasource.username", () -> System.getenv("FLYWAY_TEST_DB_USERNAME"));
        settings.add("spring.datasource.password", () -> System.getenv("FLYWAY_TEST_DB_PASSWORD"));
        settings.add("spring.datasource.driver-class-name", () -> "com.mysql.cj.jdbc.Driver");
        settings.add("spring.flyway.enabled", () -> true);
        settings.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        settings.add("spring.jpa.properties.hibernate.boot.allow_jdbc_metadata_access", () -> true);
    }

    @Test
    void authenticatesOwnersAndDeduplicatesConcurrentSubscriptionCheckoutRequests() throws Exception {
        String buyer = login("USER");
        String other = login("USER");
        long plan = basicPlan();
        String key = UUID.randomUUID().toString();
        var start = new CountDownLatch(1);
        String order;
        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(() -> {
                start.await(5, TimeUnit.SECONDS);
                return checkout(buyer, key, subscription(plan));
            });
            var retry = pool.submit(() -> {
                start.await(5, TimeUnit.SECONDS);
                return checkout(buyer, key, subscription(plan));
            });
            start.countDown();
            order = first.get(20, TimeUnit.SECONDS);
            assertThat(retry.get(20, TimeUnit.SECONDS)).isEqualTo(order);
        }
        assertThat(checkout(other, key, subscription(plan))).isNotEqualTo(order);
        assertThat(db.queryForObject("SELECT COUNT(*) FROM payment_checkout_keys WHERE request_key=?",
                Integer.class, key)).isEqualTo(2);
        send(post(CHECKOUT).header("Idempotency-Key", key), buyer, subscription(plan + 1))
                .andExpect(status().isConflict());
        http.perform(get("/api/v1/payments/{code}/status", order).header("Authorization", other))
                .andExpect(status().isNotFound());
        http.perform(get("/api/v1/payments/{code}/receipt", order).header("Authorization", buyer))
                .andExpect(status().isConflict());
        http.perform(get("/api/v1/admin/payments/providers/health").header("Authorization", buyer))
                .andExpect(status().isForbidden());
    }

    @Test
    void reconcilesCancelledAndExpiredOrdersAndClaimsEachBankTransactionOnceAcrossBothPurposes() throws Exception {
        String templateBuyer = login("USER");
        String subscriptionBuyer = login("USER");
        String admin = login("ADMIN");
        long plan = basicPlan();
        BigDecimal amount = db.queryForObject("SELECT price FROM packages WHERE package_id=?", BigDecimal.class, plan);
        String fixture = "pay-test-" + UUID.randomUUID();
        db.update("""
                INSERT INTO templates (code, name, category, is_premium, status, price, currency, created_at, updated_at)
                VALUES (?, 'Checkout Test Template', 'TRADITIONAL', true, 'ACTIVE', ?, 'USD', NOW(6), NOW(6))
                """, fixture, amount);
        long templateId = db.queryForObject("SELECT template_id FROM templates WHERE code=?", Long.class, fixture);
        String template = checkout(templateBuyer, UUID.randomUUID().toString(),
                Map.of("purpose", "TEMPLATE", "productId", templateId));
        String subscription = checkout(subscriptionBuyer, UUID.randomUUID().toString(), subscription(plan));
        send(post("/api/v1/payments/{code}/cancel", template), templateBuyer, null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("CANCELLED"));
        db.update("UPDATE subscriptions SET payment_expires_at=UTC_TIMESTAMP(6) - INTERVAL 2 MINUTE WHERE order_code=?",
                subscription);
        expiration.expirePendingOrders();
        assertThat(db.queryForObject("SELECT payment_status FROM subscriptions WHERE order_code=?", String.class,
                subscription)).isEqualTo("EXPIRED");
        http.perform(get("/api/v1/payments/{code}/status", subscription).header("Authorization", subscriptionBuyer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("EXPIRED"));

        String bankId = "BANK-" + UUID.randomUUID();
        reconcile(template, templateBuyer, bankId, amount, "USD", HostedAbaCheckout.MERCHANT)
                .andExpect(status().isForbidden());
        reconcile(template, admin, bankId, amount, "USD", "OTHER MERCHANT")
                .andExpect(status().isBadRequest());
        reconcile(template, admin, bankId, amount, "KHR", HostedAbaCheckout.MERCHANT)
                .andExpect(status().isBadRequest());
        reconcile(template, admin, bankId, amount.add(BigDecimal.ONE), "USD", HostedAbaCheckout.MERCHANT)
                .andExpect(status().isBadRequest());
        reconcile(template, admin, bankId, amount, "USD", HostedAbaCheckout.MERCHANT).andExpect(status().isOk());
        reconcile(template, admin, bankId, amount, "USD", HostedAbaCheckout.MERCHANT).andExpect(status().isOk());
        reconcile(subscription, admin, bankId, amount, "USD", HostedAbaCheckout.MERCHANT)
                .andExpect(status().isConflict());
        reconcile(subscription, admin, "BANK-" + UUID.randomUUID(), amount, "USD", HostedAbaCheckout.MERCHANT)
                .andExpect(status().isOk());
        http.perform(get("/api/v1/payments/{code}/receipt", template).header("Authorization", templateBuyer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.itemName").value("Checkout Test Template"));
        http.perform(get("/api/v1/payments/{code}/receipt", subscription).header("Authorization", subscriptionBuyer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("PAID"));
        assertThat(db.queryForObject("SELECT COUNT(*) FROM user_template_access WHERE template_id=? AND active=true",
                Integer.class, templateId)).isEqualTo(1);
        assertThat(db.queryForObject("SELECT is_active FROM subscriptions WHERE order_code=?", Boolean.class,
                subscription)).isTrue();
        assertThat(db.queryForObject("SELECT order_code FROM payment_evidence WHERE transaction_id=?", String.class,
                bankId)).isEqualTo(template);
    }

    @Test
    void authenticatedAlertWithoutAnOrderOrPayerSuffixIsStoredForReviewWithoutSettlement() throws Exception {
        String admin = login("ADMIN");
        String bankId = "BANK-" + UUID.randomUUID();
        var alert = new TelegramDetectSubscriptionPaymentRequest();
        alert.setTelegramChatId("-1001");
        alert.setTelegramMessageId(String.valueOf(Math.abs(bankId.hashCode())));
        alert.setTelegramSenderId("42");
        alert.setMerchantMessageAt(Instant.now());
        alert.setTrustedMerchantAlert(true);
        alert.setDetectedBy("isolated-fixture");
        alert.setDetectedAmount(BigDecimal.ONE);
        alert.setDetectedCurrency("USD");
        alert.setPaywayTransactionId(bankId);
        subscriptions.reconcileDirectPayWayAlert(alert);
        subscriptions.reconcileDirectPayWayAlert(alert);
        assertThat(db.queryForObject("SELECT outcome FROM payment_evidence WHERE transaction_id=?",
                String.class, bankId)).isEqualTo("REVIEW_REQUIRED");
        assertThat(db.queryForObject("SELECT order_code FROM payment_evidence WHERE transaction_id=?",
                String.class, bankId)).isNull();
        http.perform(get("/api/v1/admin/payments/reconciliation").header("Authorization", admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.items[0].outcome").value("REVIEW_REQUIRED"));
    }

    private String checkout(String buyer, String key, Map<String, Object> input) throws Exception {
        return body(send(post(CHECKOUT).header("Idempotency-Key", key), buyer, input)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.provider").value(HostedAbaCheckout.PROVIDER))
                .andExpect(jsonPath("$.data.checkout.qrString").doesNotExist())
                .andExpect(jsonPath("$.data.checkout.checkoutUrl").value("https://link.payway.com.kh/ABAPAYC8600402j")))
                .at("/data/orderCode").asText();
    }

    private ResultActions reconcile(String code, String admin, String bankId, BigDecimal amount,
                                    String currency, String merchant) throws Exception {
        return send(post("/api/v1/admin/payments/{code}/reconcile", code), admin,
                Map.of("amount", amount, "paywayTransactionId", bankId,
                        "bankRecord", Map.of("currency", currency, "merchant", merchant,
                                "successfulAndUnreversed", true, "notes", "Isolated fixture confirmed in bank record")));
    }

    private String login(String role) throws Exception {
        String email = UUID.randomUUID() + "@example.test";
        String password = "Fixture-" + UUID.randomUUID();
        db.update("""
                INSERT INTO users (full_name, email, password_hash, role, status, created_at, updated_at)
                VALUES ('Payment tester', ?, ?, ?, 'ACTIVE', NOW(6), NOW(6))
                """, email, encoder.encode(password), role);
        return "Bearer " + body(send(post("/api/auth/login"), null, Map.of("identifier", email, "password", password))
                .andExpect(status().isOk())).get("accessToken").asText();
    }

    private long basicPlan() {
        return db.queryForObject("SELECT package_id FROM packages WHERE code='BASIC' AND active=true", Long.class);
    }

    private Map<String, Object> subscription(long plan) {
        return Map.of("purpose", "SUBSCRIPTION", "productId", plan, "payerName", "Payment tester", "payerAccountLast3", "247");
    }

    private ResultActions send(MockHttpServletRequestBuilder builder, String bearer, Map<String, Object> input) throws Exception {
        if (bearer != null) builder.header("Authorization", bearer);
        if (input != null) builder.contentType("application/json").content(json.writeValueAsBytes(input));
        return http.perform(builder);
    }

    private JsonNode body(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsByteArray());
    }
}
