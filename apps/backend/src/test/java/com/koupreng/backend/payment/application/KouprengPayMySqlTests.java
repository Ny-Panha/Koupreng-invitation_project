package com.koupreng.backend.payment.application;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.koupreng.backend.payment.infrastructure.PaymentExpirationWorker;
import com.koupreng.backend.payment.infrastructure.webhook.PaymentWebhookWorker;
import com.koupreng.backend.subscription.api.dto.TelegramDetectSubscriptionPaymentRequest;
import com.koupreng.backend.subscription.application.SubscriptionService;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Base64;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.MockMvcPrint;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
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
    "app.payment.hosted.telegram-auto-settle-enabled=true",
    "app.payment.admin-secret=isolated-fixture-secret-for-payway-tests",
    "app.payment.telegram-group-ids=-1001", "app.payment.telegram-payment-bot-ids=42",
    "KOUPRENG_PAY_WEBHOOK_ENABLED=true",
    "KOUPRENG_PAY_WEBHOOK_ENDPOINT=https://pay-flow.fixture.test/payment",
    "KOUPRENG_PAY_WEBHOOK_ALLOWED_IPV4=8.8.8.8",
    "KOUPRENG_PAY_WEBHOOK_SIGNING_KEY_ID=fixture"})
@ActiveProfiles("test")
@AutoConfigureMockMvc(print = MockMvcPrint.NONE)
@EnabledIfEnvironmentVariable(named = "RUN_FLYWAY_INTEGRATION", matches = "true")
class KouprengPayMySqlTests {
    private static final String CHECKOUT = "/api/v1/payments/checkout";
    private static final String INGEST = "/api/v1/internal/subscription-payments/payway-alert";
    private final ObjectMapper json = new ObjectMapper();

    @Autowired private MockMvc http;
    @Autowired private JdbcTemplate db;
    @Autowired private PasswordEncoder encoder;
    @Autowired private PaymentExpirationWorker expiration;
    @Autowired private SubscriptionService subscriptions;
    @MockitoBean private PaymentWebhookWorker webhookWorker;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry settings) {
        settings.add("spring.datasource.url", () -> System.getenv("FLYWAY_TEST_DB_URL"));
        settings.add("spring.datasource.username", () -> System.getenv("FLYWAY_TEST_DB_USERNAME"));
        settings.add("spring.datasource.password", () -> System.getenv("FLYWAY_TEST_DB_PASSWORD"));
        settings.add("spring.datasource.driver-class-name", () -> "com.mysql.cj.jdbc.Driver");
        settings.add("spring.flyway.enabled", () -> true);
        settings.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        settings.add("spring.jpa.properties.hibernate.boot.allow_jdbc_metadata_access", () -> true);
        settings.add("KOUPRENG_PAY_WEBHOOK_SIGNING_SECRET", () -> Base64.getEncoder().encodeToString(new byte[32]));
    }

    @Test
    void authenticatesOwnersAndDeduplicatesConcurrentSubscriptionCheckoutRequests() throws Exception {
        String buyer = login("USER");
        String other = login("USER");
        long plan = basicPlan();
        var purchase = purchase("SUBSCRIPTION", plan, fixturePayer());
        String key = UUID.randomUUID().toString();
        var start = new CountDownLatch(1);
        String order;
        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(() -> {
                start.await(5, TimeUnit.SECONDS);
                return checkout(buyer, key, purchase);
            });
            var retry = pool.submit(() -> {
                start.await(5, TimeUnit.SECONDS);
                return checkout(buyer, key, purchase);
            });
            start.countDown();
            order = first.get(20, TimeUnit.SECONDS);
            assertThat(retry.get(20, TimeUnit.SECONDS)).isEqualTo(order);
        }
        assertThat(checkout(other, key, purchase("SUBSCRIPTION", plan, fixturePayer()))).isNotEqualTo(order);
        assertThat(db.queryForObject("SELECT COUNT(*) FROM payment_checkout_keys WHERE request_key=?",
                Integer.class, key)).isEqualTo(2);
        send(post(CHECKOUT).header("Idempotency-Key", key), buyer, purchase("SUBSCRIPTION", plan + 1, fixturePayer()))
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
        long templateId = fixtureTemplate(amount);
        String template = checkout(templateBuyer, UUID.randomUUID().toString(),
                purchase("TEMPLATE", templateId, fixturePayer()));
        String subscription = checkout(subscriptionBuyer, UUID.randomUUID().toString(), purchase("SUBSCRIPTION", plan, fixturePayer()));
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

    @ParameterizedTest
    @CsvSource({"true, 0", "false, 0", "true, 360", "false, 360"})
    void directTelegramAlertUnlocksOnlyTheOrderWithItsMatchingBankReference(boolean isSubscription, int deliveryDelaySeconds)
            throws Exception {
        String buyer = login("USER");
        String samePriceBuyer = login("USER");
        long plan = basicPlan();
        String purpose = isSubscription ? "SUBSCRIPTION" : "TEMPLATE";
        long id = isSubscription ? plan : fixtureTemplate(db.queryForObject("SELECT price FROM packages WHERE package_id=?",
                BigDecimal.class, plan));
        String payer = fixturePayer();
        JsonNode first = checkoutBody(buyer, UUID.randomUUID().toString(), purchase(purpose, id, payer));
        JsonNode other = checkoutBody(samePriceBuyer, UUID.randomUUID().toString(), purchase(purpose, id, fixturePayer()));
        String code = first.path("orderCode").asText();
        String reference = first.path("paymentNote").asText();
        String amount = first.path("amount").asText();
        assertThat(reference).startsWith("KPR-" + code);
        Instant sent = Instant.now().minusSeconds(deliveryDelaySeconds);
        if (deliveryDelaySeconds > 0) {
            String backdateOrder = isSubscription ? "UPDATE subscriptions SET created_at=? WHERE order_code=?"
                    : "UPDATE template_payment_orders SET created_at=? WHERE order_code=?";
            assertThat(db.update(backdateOrder, Timestamp.from(sent.minusSeconds(60)), code)).isEqualTo(1);
        }
        String time = sent.atZone(ZoneId.of("Asia/Phnom_Penh"))
                .format(DateTimeFormatter.ofPattern("MMM d, h:mm a", Locale.ENGLISH));
        String transaction = String.valueOf(System.nanoTime() & Long.MAX_VALUE);
        String raw = "$" + amount + " paid by " + payer + " (*247) on " + time + " via ABA PAY at "
                + HostedAbaCheckout.MERCHANT + ". Trx. ID: " + transaction + ", APV: 123456. Remark: " + reference;
        Map<String, Object> alert = Map.ofEntries(Map.entry("rawMessage", raw), Map.entry("detectedBy", "isolated-fixture"),
                Map.entry("telegramChatId", "-1001"), Map.entry("telegramSenderId", "42"),
                Map.entry("telegramMessageId", transaction), Map.entry("trustedMerchantAlert", true),
                Map.entry("merchantMessageAt", sent.toString()), Map.entry("detectedOrderCode", code),
                Map.entry("detectedAmount", amount), Map.entry("detectedCurrency", "USD"),
                Map.entry("payerAccountLast3", "247"), Map.entry("paywayTransactionId", transaction),
                Map.entry("paywayApprovalCode", "123456"), Map.entry("remark", reference));
        send(post(INGEST), null, alert).andExpect(status().isUnauthorized());
        var conflicting = new HashMap<>(alert);
        String conflictingTransaction = transaction + "9";
        conflicting.put("paywayTransactionId", conflictingTransaction);
        conflicting.put("telegramMessageId", conflictingTransaction);
        conflicting.put("rawMessage", raw.replace(transaction, conflictingTransaction)
                .replace(reference, other.path("paymentNote").asText()));
        ingest(conflicting)
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("REVIEW_REQUIRED"));
        int suffix = 0;
        for (String mismatch : java.util.List.of(raw.replace(payer, "Unrelated payer"),
                raw.replace("*247", "*837"), raw.replace("$" + amount, "$2.95"),
                raw.replace("$" + amount, "KHR 1"))) {
            String mismatchedTransaction = transaction + "8" + suffix++;
            var mismatchedAlert = new HashMap<>(alert);
            mismatchedAlert.put("paywayTransactionId", mismatchedTransaction);
            mismatchedAlert.put("telegramMessageId", mismatchedTransaction);
            mismatchedAlert.put("rawMessage", mismatch.replace(transaction, mismatchedTransaction));
            ingest(mismatchedAlert).andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("REVIEW_REQUIRED"));
        }
        http.perform(get("/api/v1/payments/{code}/status", code).header("Authorization", buyer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("PENDING"));
        ingest(alert)
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("PAID"));
        ingest(alert)
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("ALREADY_PROCESSED"));
        assertThat(db.queryForObject("""
                SELECT COUNT(*) FROM payment_webhook_outbox
                WHERE payment_id=? AND event_type IN ('payment.completed', ?)
                """, Integer.class, code, isSubscription ? "subscription.activated" : "template.access_granted"))
                .isEqualTo(2);
        http.perform(get("/api/v1/payments/{code}/receipt", code).header("Authorization", buyer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("PAID"));
        http.perform(get("/api/v1/payments/{code}/status", other.path("orderCode").asText())
                        .header("Authorization", samePriceBuyer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("PENDING"));
    }

    @Test
    void onePayerTupleCanReserveOnlyOneOpenOrderAcrossProducts() throws Exception {
        String templateBuyer = login("USER");
        String subscriptionBuyer = login("USER");
        long plan = basicPlan();
        long template = fixtureTemplate(db.queryForObject("SELECT price FROM packages WHERE package_id=?", BigDecimal.class, plan));
        String payer = fixturePayer();
        var start = new CountDownLatch(1);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var one = pool.submit(() -> {
                start.await(5, TimeUnit.SECONDS);
                return send(post(CHECKOUT).header("Idempotency-Key", UUID.randomUUID().toString()),
                        templateBuyer, purchase("TEMPLATE", template, payer)).andReturn().getResponse().getStatus();
            });
            var two = pool.submit(() -> {
                start.await(5, TimeUnit.SECONDS);
                return send(post(CHECKOUT).header("Idempotency-Key", UUID.randomUUID().toString()),
                        subscriptionBuyer, purchase("SUBSCRIPTION", plan, "  " + payer.toUpperCase(Locale.ROOT) + " "))
                        .andReturn().getResponse().getStatus();
            });
            start.countDown();
            assertThat(java.util.List.of(one.get(20, TimeUnit.SECONDS), two.get(20, TimeUnit.SECONDS)))
                    .containsExactlyInAnyOrder(200, 409);
        }
    }

    @Test
    void recoveryKeepsOriginalUnreferencedFundsAndNeverConfirmsACustomerClaim() throws Exception {
        String buyer = login("USER");
        String other = login("USER");
        String payer = fixturePayer();
        JsonNode order = checkoutBody(buyer, UUID.randomUUID().toString(), purchase("SUBSCRIPTION", basicPlan(), payer));
        String code = order.path("orderCode").asText();
        String amount = order.path("amount").asText();
        String transaction = String.valueOf(System.nanoTime() & Long.MAX_VALUE);
        String recovery = "/api/v1/payments/" + code + "/recovery";
        Map<String, Object> lookup = Map.of("transactionId", transaction, "approvalCode", "648921");
        send(post(recovery), other, lookup).andExpect(status().isNotFound());
        send(post(recovery), buyer, lookup).andExpect(status().isOk())
                .andExpect(jsonPath("$.data").value("WAITING_FOR_EVIDENCE"));
        send(get(recovery), buyer, null).andExpect(jsonPath("$.data").value("WAITING_FOR_EVIDENCE"));
        Instant sent = Instant.now();
        String bankTime = sent.atZone(ZoneId.of("Asia/Phnom_Penh"))
                .format(DateTimeFormatter.ofPattern("MMM d, h:mm a", Locale.ENGLISH));
        String raw = "$" + amount + " paid by " + payer + " (*247) on " + bankTime + " via ABA PAY at "
                + HostedAbaCheckout.MERCHANT + ". Trx. ID: " + transaction + ", APV: 648921.";
        var alert = new HashMap<String, Object>(Map.ofEntries(Map.entry("rawMessage", raw),
                Map.entry("detectedBy", "isolated-fixture"), Map.entry("telegramChatId", "-1001"),
                Map.entry("telegramSenderId", "99"), Map.entry("telegramMessageId", transaction),
                Map.entry("trustedMerchantAlert", true), Map.entry("merchantMessageAt", sent.toString()),
                Map.entry("detectedAmount", amount), Map.entry("detectedCurrency", "USD"),
                Map.entry("payerAccountLast3", "247"), Map.entry("paywayTransactionId", transaction),
                Map.entry("paywayApprovalCode", "648921")));
        ingest(alert).andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("UNMATCHED"));
        assertThat(db.queryForObject("SELECT COUNT(*) FROM payment_evidence WHERE transaction_id=?",
                Integer.class, transaction)).isZero();
        alert.put("telegramSenderId", "42");
        ingest(alert).andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("REVIEW_REQUIRED"));
        ingest(alert).andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("REVIEW_REQUIRED"));
        assertThat(db.queryForObject("SELECT COUNT(*) FROM payment_evidence WHERE transaction_id=? AND order_code IS NULL",
                Integer.class, transaction)).isEqualTo(1);
        send(get(recovery), buyer, null).andExpect(jsonPath("$.data").value("EVIDENCE_RECEIVED"));
        send(get("/api/v1/payments/{code}/status", code), buyer, null).andExpect(jsonPath("$.data.status").value("PENDING"));
        send(get("/api/v1/payments/{code}/receipt", code), buyer, null).andExpect(status().isConflict());
        send(post(recovery), buyer, Map.of("transactionId", transaction, "approvalCode", "999999"))
                .andExpect(status().isOk());
        send(get(recovery), buyer, null).andExpect(jsonPath("$.data").value("WAITING_FOR_EVIDENCE"));
    }

    private long fixtureTemplate(BigDecimal amount) {
        String fixture = "pay-test-" + UUID.randomUUID();
        db.update("""
                INSERT INTO templates (code, name, category, is_premium, status, price, currency, created_at, updated_at)
                VALUES (?, 'Checkout Test Template', 'TRADITIONAL', true, 'ACTIVE', ?, 'USD', NOW(6), NOW(6))
                """, fixture, amount);
        return db.queryForObject("SELECT template_id FROM templates WHERE code=?", Long.class, fixture);
    }

    private String checkout(String buyer, String key, Map<String, Object> input) throws Exception {
        return checkoutBody(buyer, key, input).path("orderCode").asText();
    }

    private JsonNode checkoutBody(String buyer, String key, Map<String, Object> input) throws Exception {
        return body(send(post(CHECKOUT).header("Idempotency-Key", key), buyer, input)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.provider").value(HostedAbaCheckout.PROVIDER))
                .andExpect(jsonPath("$.data.checkout.qrString").doesNotExist())
                .andExpect(jsonPath("$.data.checkout.checkoutUrl").value("https://link.payway.com.kh/ABAPAYC8600402j")))
                .path("data");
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

    private Map<String, Object> purchase(String purpose, long id, String payer) {
        return Map.of("purpose", purpose, "productId", id, "payerName", payer, "payerAccountLast3", "247");
    }

    private String fixturePayer() {
        return "Fixture " + UUID.randomUUID().toString().substring(0, 8);
    }

    private ResultActions ingest(Map<String, Object> alert) throws Exception {
        return send(post(INGEST).header("X-ADMIN-PAYMENT-SECRET", "isolated-fixture-secret-for-payway-tests"), null, alert);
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
