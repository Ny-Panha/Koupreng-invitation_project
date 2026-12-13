package com.koupreng.backend.subscription.application;

import com.koupreng.backend.payment.api.dto.ConfirmPaymentRequest;
import com.koupreng.backend.payment.domain.PaymentStatus;
import com.koupreng.backend.payment.domain.TemplatePaymentOrder;
import com.koupreng.backend.payment.infrastructure.persistence.TemplatePaymentOrderRepository;
import com.koupreng.backend.subscription.api.dto.TelegramDetectSubscriptionPaymentRequest;
import com.koupreng.backend.subscription.domain.SubscriptionPaymentDetectionStatus;
import com.koupreng.backend.subscription.domain.Subscription;
import com.koupreng.backend.subscription.domain.SubscriptionPackage;
import com.koupreng.backend.subscription.infrastructure.persistence.SubscriptionRepository;
import com.koupreng.backend.subscription.infrastructure.persistence.SubscriptionPackageRepository;
import com.koupreng.backend.user.domain.AppUser;
import com.koupreng.backend.user.domain.Role;
import com.koupreng.backend.user.infrastructure.persistence.AppUserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {"app.payment.telegram-group-ids=-1001", "app.payment.telegram-payment-bot-ids=42"})
@ActiveProfiles("test")
@EnabledIfEnvironmentVariable(named = "RUN_FLYWAY_INTEGRATION", matches = "true")
class SubscriptionIntegrityMySqlTests {
    @Autowired private SubscriptionService service;
    @Autowired private SubscriptionRepository subscriptions;
    @Autowired private SubscriptionPackageRepository packages;
    @Autowired private AppUserRepository users;
    @Autowired private JdbcClient jdbc;
    @Autowired private TemplatePaymentOrderRepository templates;
    @Autowired private PlatformTransactionManager transactions;
    @Autowired private com.koupreng.backend.payment.application.PaymentEvidenceService evidenceService;
    @Autowired private com.koupreng.backend.payment.infrastructure.persistence.PaymentEvidenceRepository evidenceRepository;
    @Autowired private com.koupreng.backend.payment.infrastructure.config.PaymentProperties paymentProperties;
    @Autowired private com.koupreng.backend.notification.infrastructure.persistence.NotificationRepository notifications;

    private static String isolatedSchemaName;
    private static String isolatedBaseUrl;
    private static String isolatedUsername;
    private static String isolatedPassword;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        // Hosted checkout history makes legacy auto-settlement review-only by design.
        // Provision an isolated disposable schema on localhost when sharing FLYWAY_TEST_DB_ across combined runs.
        String prefix = System.getenv("SUBSCRIPTION_TEST_DB_URL") != null ? "SUBSCRIPTION_TEST_DB_" : "FLYWAY_TEST_DB_";
        String url = required(prefix + "URL");
        String username = required(prefix + "USERNAME");
        String password = required(prefix + "PASSWORD");
        final String jdbcUrl = ("FLYWAY_TEST_DB_".equals(prefix) && isLocalhostJdbcUrl(url))
                ? provisionIsolatedSchema(url, username, password)
                : url;
        registry.add("spring.datasource.url", () -> jdbcUrl);
        registry.add("spring.datasource.username", () -> username);
        registry.add("spring.datasource.password", () -> password);
        registry.add("spring.datasource.driver-class-name", () -> "com.mysql.cj.jdbc.Driver");
        registry.add("spring.flyway.enabled", () -> true);
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        registry.add("spring.jpa.database-platform", () -> "org.hibernate.dialect.MySQLDialect");
        registry.add("spring.jpa.properties.hibernate.boot.allow_jdbc_metadata_access", () -> true);
    }

    @org.junit.jupiter.api.AfterAll
    static void dropIsolatedSchema() {
        if (isolatedSchemaName == null || isolatedBaseUrl == null) return;
        try (var conn = java.sql.DriverManager.getConnection(isolatedBaseUrl, isolatedUsername, isolatedPassword);
             var stmt = conn.createStatement()) {
            stmt.executeUpdate("DROP DATABASE IF EXISTS `" + isolatedSchemaName + "`");
        } catch (Exception ignored) {
            // Best-effort cleanup of test-owned disposable schema.
        } finally {
            isolatedSchemaName = null;
        }
    }

    private static boolean isLocalhostJdbcUrl(String url) {
        return url != null && (url.contains("//127.0.0.1:") || url.contains("//localhost:"));
    }

    private static String provisionIsolatedSchema(String url, String username, String password) {
        int queryIdx = url.indexOf('?');
        String withoutQuery = queryIdx >= 0 ? url.substring(0, queryIdx) : url;
        String query = queryIdx >= 0 ? url.substring(queryIdx) : "";
        int lastSlash = withoutQuery.lastIndexOf('/');
        if (lastSlash <= "jdbc:mysql://".length()) return url;
        String serverUrl = withoutQuery.substring(0, lastSlash) + query;
        String schema = "koupreng_sub_iso_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        try (var conn = java.sql.DriverManager.getConnection(serverUrl, username, password);
             var stmt = conn.createStatement()) {
            stmt.executeUpdate("CREATE DATABASE `" + schema + "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
            isolatedSchemaName = schema;
            isolatedBaseUrl = serverUrl;
            isolatedUsername = username;
            isolatedPassword = password;
            return withoutQuery.substring(0, lastSlash + 1) + schema + query;
        } catch (Exception ignored) {
            return url;
        }
    }

    @Test
    void expiredFlagIsClosedBeforeRenewalAndRepeatedConfirmationIsIdempotent() {
        AppUser user = user();
        Subscription previous = order(user, true, Instant.now().minusSeconds(60));
        Subscription replacement = order(user, false, null);
        confirm(replacement);
        Subscription closed = subscriptions.findById(previous.getId()).orElseThrow();
        assertFalse(closed.isActive());
        assertEquals("EXPIRED", closed.getStatus());
        assertEquals("PAID", closed.getPaymentStatus());
        Subscription active = subscriptions.findById(replacement.getId()).orElseThrow();
        assertTrue(active.isActive());
        Instant confirmedAt = active.getConfirmedAt();
        confirm(replacement);
        assertEquals(confirmedAt, subscriptions.findById(replacement.getId()).orElseThrow().getConfirmedAt());
        assertEquals(1, activeCount(user));
    }

    @Test
    void activeReplacementPreservesPaidHistory() {
        AppUser user = user();
        Subscription previous = order(user, true, Instant.now().plusSeconds(3600));
        Subscription replacement = order(user, false, null);
        confirm(replacement);
        Subscription closed = subscriptions.findById(previous.getId()).orElseThrow();
        assertEquals("REPLACED", closed.getStatus());
        assertEquals("PAID", closed.getPaymentStatus());
        assertFalse(closed.isActive());
        assertEquals(1, activeCount(user));
    }

    @Test
    void simultaneousActivationSerializesAndRetainsExactlyOneActiveSlot() throws Exception {
        AppUser user = user();
        Subscription first = order(user, false, null);
        Subscription second = order(user, false, null);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var one = executor.submit(() -> { confirmTogether(first, ready, start); return null; });
            var two = executor.submit(() -> { confirmTogether(second, ready, start); return null; });
            assertTrue(ready.await(5, TimeUnit.SECONDS));
            start.countDown();
            one.get(20, TimeUnit.SECONDS);
            two.get(20, TimeUnit.SECONDS);
        }
        assertEquals(1, activeCount(user));
        assertEquals("PAID", subscriptions.findById(first.getId()).orElseThrow().getPaymentStatus());
        assertEquals("PAID", subscriptions.findById(second.getId()).orElseThrow().getPaymentStatus());
    }

    @Test
    void rollbackRestoresPreviousActiveSlotAndLeavesReplacementPending() {
        AppUser user = user();
        Subscription previous = order(user, true, Instant.now().minusSeconds(60));
        Subscription replacement = order(user, false, null);
        new TransactionTemplate(transactions).executeWithoutResult(status -> {
            confirm(replacement);
            status.setRollbackOnly();
        });
        assertTrue(subscriptions.findById(previous.getId()).orElseThrow().isActive());
        Subscription pending = subscriptions.findById(replacement.getId()).orElseThrow();
        assertFalse(pending.isActive());
        assertEquals("PENDING", pending.getPaymentStatus());
        assertEquals(1, activeCount(user));
    }

    private void confirmTogether(Subscription order, CountDownLatch ready, CountDownLatch start) throws Exception {
        ready.countDown();
        if (!start.await(5, TimeUnit.SECONDS)) { throw new IllegalStateException("Activation start timed out"); }
        confirm(order);
    }

    @Test
    void merchantAlertRequiresBankRecordAndSettlementIsIdempotent() {
        Subscription pending = order(user(), false, null);
        pending.setAmount(new BigDecimal("27.13"));
        pending.setPayerName("FIXTURE USER");
        pending.setPayerAccountLast3("982");
        subscriptions.saveAndFlush(pending);
        var request = new TelegramDetectSubscriptionPaymentRequest();
        request.setPaywayTransactionId("SIM-" + UUID.randomUUID());
        request.setRawMessage("USD 27.13 paid by FIXTURE USER (*982). Trx. ID: " + request.getPaywayTransactionId());
        request.setDetectedAmount(pending.getAmount());
        request.setDetectedCurrency("USD");
        request.setPayerName(" fixture   user ");
        request.setPayerAccountLast3("982");
        request.setDetectedBy("telegram-payway-bot:42");
        request.setTelegramChatId("-1001");
        request.setTelegramSenderId("42");
        request.setTelegramMessageId("900000" + pending.getId());
        request.setTrustedMerchantAlert(true);
        request.setMerchantMessageAt(Instant.now());
        assertEquals(SubscriptionPaymentDetectionStatus.REVIEW_REQUIRED,
                service.detectTelegramPayment(request).status());
        assertFalse(subscriptions.findById(pending.getId()).orElseThrow().isActive());
        var verification = new ConfirmPaymentRequest(pending.getOrderCode(), pending.getAmount(),
                "integrity-fixture", "SUBSCRIPTION", request.getPaywayTransactionId(), verifiedBankRecord());
        service.confirmManualPayment(verification);
        Instant end = subscriptions.findById(pending.getId()).orElseThrow().getEndDate();
        service.confirmManualPayment(verification);
        assertEquals(end, subscriptions.findById(pending.getId()).orElseThrow().getEndDate());
        assertEquals("MANUAL_ADMIN", subscriptions.findById(pending.getId()).orElseThrow().getConfirmSource());
    }

    @Test
    void directOriginalAlertAutoSettlesExactNameOnceAmongSameAmountAndSuffix() {
        enableDirectAlertSettlement();
        Subscription winner = alertsOrder("DEMO   PAYER", "831");
        Subscription other = alertsOrder("ANOTHER PAYER", "831");
        var alert = directAlert(winner);
        alert.setPayerName("demo payer");
        assertEquals(SubscriptionPaymentDetectionStatus.PAID, service.reconcileDirectPayWayAlert(alert).status());
        assertEquals(SubscriptionPaymentDetectionStatus.ALREADY_PROCESSED, service.reconcileDirectPayWayAlert(alert).status());
        var paid = subscriptions.findById(winner.getId()).orElseThrow();
        assertEquals("PAID", paid.getPaymentStatus());
        assertTrue(paid.isActive());
        assertEquals("PAYWAY_TELEGRAM", paid.getConfirmSource());
        assertFalse(subscriptions.findById(other.getId()).orElseThrow().isActive());
        var evidence = evidenceRepository.findById(alert.getPaywayTransactionId()).orElseThrow();
        assertEquals(paid.getOrderCode(), evidence.getOrderCode());
        assertEquals("PAYWAY_TELEGRAM", evidence.getVerificationMethod());
        assertEquals("telegram-bot:42", evidence.getVerifiedBy());
    }

    @Test
    void anExistingReviewCandidateWithTheSamePayerPreventsAutomaticSettlement() {
        enableDirectAlertSettlement();
        Subscription pending = alertsOrder("DEMO PAYER", "832");
        Subscription competing = alertsOrder("Demo Payer", "832");
        competing.setStatus("REVIEW_REQUIRED");
        subscriptions.saveAndFlush(competing);
        var alert = directAlert(pending);
        setCheckoutCreatedAt(competing, alert.getMerchantMessageAt().truncatedTo(ChronoUnit.MINUTES).plusSeconds(10));
        assertEquals(SubscriptionPaymentDetectionStatus.REVIEW_REQUIRED, service.reconcileDirectPayWayAlert(alert).status());
        assertFalse(subscriptions.findById(pending.getId()).orElseThrow().isActive());
        assertFalse(subscriptions.findById(competing.getId()).orElseThrow().isActive());
        assertNull(evidenceRepository.findById(alert.getPaywayTransactionId()).orElseThrow().getVerificationMethod());
    }

    @org.junit.jupiter.params.ParameterizedTest
    @org.junit.jupiter.params.provider.ValueSource(ints = {-1, 0, 20, 61})
    void automatedSettlementRequiresCheckoutAtOrBeforeTheStartOfTheBankMinute(int creationOffsetSeconds) {
        enableDirectAlertSettlement();
        String suffix = Integer.toString(880 + creationOffsetSeconds);
        Subscription order = alertsOrder("DEMO PAYER", suffix);
        Instant bankMinute = recentBankMinute();
        setCheckoutCreatedAt(order, bankMinute.plusSeconds(creationOffsetSeconds));
        var alert = directAlert(order, bankMinute);

        boolean eligible = creationOffsetSeconds <= 0;
        assertEquals(eligible ? SubscriptionPaymentDetectionStatus.PAID : SubscriptionPaymentDetectionStatus.REVIEW_REQUIRED,
                service.reconcileDirectPayWayAlert(alert).status());
        var refreshed = subscriptions.findById(order.getId()).orElseThrow();
        assertEquals(eligible, refreshed.isActive());
        if (!eligible) assertEquals("REVIEW_REQUIRED", refreshed.getStatus());
    }

    @Test
    void aCompetingTemplateWithTheSameAmountAndCurrencyPreventsAutomaticSettlement() {
        enableDirectAlertSettlement();
        Subscription subscription = alertsOrder("DEMO PAYER", "872");
        subscription.setAmount(new BigDecimal("0.03"));
        subscriptions.saveAndFlush(subscription);
        Instant bankMinute = recentBankMinute();
        var template = templateOrder(subscription.getAmount(), "ABA_PAYWAY_DYNAMIC_QR_SANDBOX",
                PaymentStatus.PENDING, Instant.now().plusSeconds(120));
        jdbc.sql("UPDATE template_payment_orders SET created_at = :created WHERE order_code = :code")
                .param("created", java.time.LocalDateTime.ofInstant(bankMinute, java.time.ZoneOffset.UTC))
                .param("code", template.getOrderCode()).update();

        assertEquals(SubscriptionPaymentDetectionStatus.REVIEW_REQUIRED,
                service.reconcileDirectPayWayAlert(directAlert(subscription, bankMinute)).status());
        assertFalse(subscriptions.findById(subscription.getId()).orElseThrow().isActive());
    }

    @Test
    void hostedTemplateHistoryKeepsLegacyAlertsInReviewEvenWithoutAnOverlappingOrder() {
        enableDirectAlertSettlement();
        Subscription pending = alertsOrder("DEMO PAYER", "835");
        var alert = directAlert(pending);
        new TransactionTemplate(transactions).executeWithoutResult(status -> {
            status.setRollbackOnly();
            templateOrder(new BigDecimal("27.19"), "ABA_WEB_CHECKOUT", PaymentStatus.EXPIRED,
                    alert.getMerchantMessageAt().minusSeconds(600));
            assertEquals(SubscriptionPaymentDetectionStatus.REVIEW_REQUIRED,
                    service.reconcileDirectPayWayAlert(alert).status());
            assertFalse(subscriptions.findById(pending.getId()).orElseThrow().isActive());
            assertEquals("REVIEW_REQUIRED", subscriptions.findById(pending.getId()).orElseThrow().getStatus());
            assertNull(evidenceRepository.findById(alert.getPaywayTransactionId()).orElseThrow().getVerificationMethod());
        });
    }

    private TemplatePaymentOrder templateOrder(BigDecimal amount, String provider, PaymentStatus status, Instant expiresAt) {
        var template = new TemplatePaymentOrder();
        template.setUser(user());
        template.setOrderCode("QA-" + UUID.randomUUID());
        template.setTransactionId("QA-" + UUID.randomUUID());
        template.setTemplateId(1L);
        template.setTemplateName("Fixture template");
        template.setPackageName("Fixture package");
        template.setAmount(amount);
        template.setCurrency("USD");
        template.setProvider(provider);
        template.setStatus(status);
        template.setExpiresAt(expiresAt);
        return templates.saveAndFlush(template);
    }

    @org.junit.jupiter.params.ParameterizedTest
    @org.junit.jupiter.params.provider.ValueSource(strings = {"merchant", "group", "sender", "amount", "name", "opt-out"})
    void directAlertWithAConfirmationGuardFailureRemainsUnpaid(String failure) {
        enableDirectAlertSettlement();
        Subscription pending = alertsOrder("DEMO PAYER", "833");
        var alert = directAlert(pending);
        switch (failure) {
            case "merchant" -> alert.setRawMessage(alert.getRawMessage().replace("KOEURNG VIREAK", "OTHER MERCHANT"));
            case "group" -> alert.setTelegramChatId("-1002");
            case "sender" -> alert.setTelegramSenderId("999");
            case "amount" -> alert.setRawMessage(alert.getRawMessage().replace("$0.01", "$0.02"));
            case "name" -> alert.setPayerName("Someone Else");
            case "opt-out" -> paymentProperties.setSubscriptionPayWayTelegramAutoSettleEnabled(false);
            default -> throw new AssertionError(failure);
        }
        assertEquals(SubscriptionPaymentDetectionStatus.REVIEW_REQUIRED, service.reconcileDirectPayWayAlert(alert).status());
        assertFalse(subscriptions.findById(pending.getId()).orElseThrow().isActive());
    }

    @Test
    void legacyIngestRemainsReviewOnlyWhenAutomaticSettlementIsEnabled() {
        enableDirectAlertSettlement();
        Subscription order = alertsOrder("DEMO PAYER", "834");
        assertEquals(SubscriptionPaymentDetectionStatus.REVIEW_REQUIRED, service.detectTelegramPayment(directAlert(order)).status());
    }

    @org.junit.jupiter.api.AfterEach
    void resetDirectAlertSettlement() {
        paymentProperties.setSubscriptionPayWayTelegramAutoSettleEnabled(false);
        paymentProperties.setAdminSecret("change-me-local-only");
    }

    private void enableDirectAlertSettlement() {
        paymentProperties.setSubscriptionPayWayTelegramAutoSettleEnabled(true);
        paymentProperties.setAdminSecret("test-administrator-key-".repeat(2));
    }

    private Subscription alertsOrder(String name, String suffix) {
        var pending = order(user(), false, null);
        pending.setProvider("ABA_PAYWAY_STATIC_TELEGRAM");
        pending.setAmount(new BigDecimal("0.01"));
        pending.setPayerName(name);
        pending.setPayerAccountLast3(suffix);
        return subscriptions.saveAndFlush(pending);
    }

    private TelegramDetectSubscriptionPaymentRequest directAlert(Subscription order) {
        Instant bankMinute = recentBankMinute();
        setCheckoutCreatedAt(order, bankMinute.minusSeconds(1));
        return directAlert(order, bankMinute);
    }

    private Instant recentBankMinute() {
        return Instant.now().truncatedTo(ChronoUnit.MINUTES).minusSeconds(120);
    }

    private void setCheckoutCreatedAt(Subscription order, Instant created) {
        jdbc.sql("UPDATE subscriptions SET created_at = :created WHERE order_code = :code")
                // Hibernate maps Instant to UTC DATETIME; Timestamp would use the laptop's timezone.
                .param("created", java.time.LocalDateTime.ofInstant(created, java.time.ZoneOffset.UTC))
                .param("code", order.getOrderCode()).update();
        assertEquals(created, subscriptions.findById(order.getId()).orElseThrow().getCreatedAt(),
                "The JDBC fixture timestamp must roundtrip through Hibernate without a timezone shift");
    }

    private TelegramDetectSubscriptionPaymentRequest directAlert(Subscription order, Instant bankMinute) {
        Instant posted = bankMinute.plusSeconds(45);
        String time = java.time.format.DateTimeFormatter.ofPattern("MMM d, hh:mm a", java.util.Locale.ENGLISH)
                .withZone(java.time.ZoneId.of("Asia/Phnom_Penh")).format(posted);
        String id = "990" + order.getId();
        var alert = new TelegramDetectSubscriptionPaymentRequest();
        alert.setRawMessage("$" + order.getAmount().toPlainString() + " paid by DEMO PAYER (*" + order.getPayerAccountLast3()
                + ") on " + time + " via ABA PAY at KOEURNG VIREAK. Trx. ID: " + id + ", APV: 123456.");
        alert.setDetectedBy("telegram-payway-bot");
        alert.setDetectedAmount(order.getAmount());
        alert.setDetectedCurrency(order.getCurrency());
        alert.setPayerName("DEMO PAYER");
        alert.setPayerAccountLast3(order.getPayerAccountLast3());
        alert.setPaywayTransactionId(id);
        alert.setPaywayApprovalCode("123456");
        alert.setTransactionDateText(time);
        alert.setTelegramChatId("-1001");
        alert.setTelegramSenderId("42");
        alert.setTelegramMessageId(id);
        alert.setMerchantMessageAt(posted);
        alert.setTrustedMerchantAlert(true);
        return alert;
    }

    @Test
    void rolledBackActivationDoesNotLeaveADeliverableSuccessNotification() {
        Subscription pending = order(user(), false, null);
        new TransactionTemplate(transactions).executeWithoutResult(status -> {
            confirm(pending);
            status.setRollbackOnly();
        });
        assertTrue(notifications.findAll().stream().noneMatch(n ->
                ("subscription-paid:" + pending.getOrderCode()).equals(n.getPaymentDeliveryKey())));
        assertFalse(subscriptions.findById(pending.getId()).orElseThrow().isActive());
    }

    private void confirm(Subscription order) {
        String transactionId = "QA-" + order.getId();
        if (evidenceRepository.findById(transactionId).isEmpty()) {
            new TransactionTemplate(transactions).executeWithoutResult(status -> evidenceService.record(transactionId,
                    BigDecimal.ONE, "USD", "-1001", String.valueOf(order.getId()), "42", true, Instant.now(),
                    "FIXTURE", "247", null, order.getOrderCode()));
        }
        service.confirmManualPayment(new ConfirmPaymentRequest(order.getOrderCode(), BigDecimal.ONE,
                "integrity-fixture", "SUBSCRIPTION", transactionId, verifiedBankRecord()));
    }

    private com.koupreng.backend.payment.api.dto.BankRecordVerification verifiedBankRecord() {
        return new com.koupreng.backend.payment.api.dto.BankRecordVerification(
                "USD", "KOEURNG VIREAK", "Verified sandbox merchant record", true);
    }

    private long activeCount(AppUser user) {
        return subscriptions.findByUserIdOrderByCreatedAtDesc(user.getId()).stream().filter(Subscription::isActive).count();
    }

    private Subscription order(AppUser user, boolean active, Instant end) {
        SubscriptionPackage plan = packages.findAll().getFirst();
        Subscription order = new Subscription();
        order.setUser(user);
        order.setSubscriptionPackage(plan);
        order.setOrderCode("SUB" + UUID.randomUUID().toString().replace("-", "").toUpperCase(java.util.Locale.ROOT));
        order.setAmount(BigDecimal.ONE);
        order.setCurrency("USD");
        order.setActive(active);
        order.setStatus(active ? "ACTIVE" : "PENDING_PAYMENT");
        order.setPaymentStatus(active ? "PAID" : "PENDING");
        order.setEndDate(end);
        order.setPaymentExpiresAt(Instant.now().plusSeconds(1800));
        return subscriptions.saveAndFlush(order);
    }

    private AppUser user() {
        AppUser user = new AppUser();
        user.setFullName("Subscription integrity fixture");
        user.setEmail("subscription-" + UUID.randomUUID() + "@example.com");
        user.setRole(Role.USER);
        return users.saveAndFlush(user);
    }

    private static String required(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) { throw new IllegalStateException(name + " is required"); }
        return value;
    }
}
