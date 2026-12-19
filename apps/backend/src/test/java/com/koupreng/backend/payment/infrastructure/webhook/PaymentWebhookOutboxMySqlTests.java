package com.koupreng.backend.payment.infrastructure.webhook;

import com.koupreng.backend.payment.application.webhook.PaymentWebhookEvent;
import com.koupreng.backend.payment.infrastructure.persistence.PaymentWebhookRepository;
import com.koupreng.backend.payment.infrastructure.persistence.PaymentWebhookRepository.Work;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.AdditionalMatchers.aryEq;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "KOUPRENG_PAY_WEBHOOK_ENABLED=true",
        "KOUPRENG_PAY_WEBHOOK_ENDPOINT=https://hooks.example.com/payments",
        "KOUPRENG_PAY_WEBHOOK_ALLOWED_IPV4=8.8.8.8",
        "KOUPRENG_PAY_WEBHOOK_SIGNING_KEY_ID=fixture"
})
@ActiveProfiles("test")
@AutoConfigureMockMvc
@EnabledIfEnvironmentVariable(named = "RUN_FLYWAY_INTEGRATION", matches = "true")
class PaymentWebhookOutboxMySqlTests {
    @Autowired private PaymentWebhookRepository repository;
    @Autowired private PlatformTransactionManager manager;
    @Autowired private ApplicationEventPublisher events;
    @Autowired private MockMvc http;
    /** Repository fixtures drive delivery state. This test never sends a real HTTPS request. */
    @MockitoBean private PaymentWebhookWorker worker;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("FLYWAY_TEST_DB_URL"));
        registry.add("spring.datasource.username", () -> System.getenv("FLYWAY_TEST_DB_USERNAME"));
        registry.add("spring.datasource.password", () -> System.getenv("FLYWAY_TEST_DB_PASSWORD"));
        registry.add("spring.datasource.driver-class-name", () -> "com.mysql.cj.jdbc.Driver");
        registry.add("spring.flyway.enabled", () -> true);
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        registry.add("spring.jpa.database-platform", () -> "org.hibernate.dialect.MySQLDialect");
        registry.add("spring.jpa.properties.hibernate.boot.allow_jdbc_metadata_access", () -> true);
        registry.add("KOUPRENG_PAY_WEBHOOK_SIGNING_SECRET", PaymentWebhookOutboxMySqlTests::testKeyMaterial);
    }

    @Test
    void outboxUsesSameCommitAndKeepsOneEventPerMilestone() {
        var tx = new TransactionTemplate(manager);
        var event = new PaymentWebhookEvent(PaymentWebhookEvent.Type.PAYMENT_COMPLETED, "qa-" + UUID.randomUUID(),
                "SUB-QA", "ABA_WEB_CHECKOUT", new BigDecimal("13.00"), "USD", "PAID", false);
        tx.executeWithoutResult(status -> {
            events.publishEvent(event);
            status.setRollbackOnly();
        });
        assertEquals(0, count(event.paymentId()));

        events.publishEvent(event);
        assertEquals(0, count(event.paymentId()));
        tx.executeWithoutResult(status -> {
            events.publishEvent(event);
            events.publishEvent(event);
            assertEquals(0, count(event.paymentId()));
        });
        assertEquals(1, count(event.paymentId()));
    }

    @Test
    void concurrentClaimsHaveOneOwnerAndAStaleWorkerCannotOverwriteNewerStatus() throws Exception {
        var tx = new TransactionTemplate(manager);
        String receiver = UUID.randomUUID().toString();
        Instant now = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MILLIS);
        long id = seed(tx, receiver, now);
        var ready = new CountDownLatch(2);
        var start = new CountDownLatch(1);
        Work claimed;
        try (var threads = Executors.newFixedThreadPool(2)) {
            var one = threads.submit(() -> claimTogether(receiver, now, ready, start));
            var two = threads.submit(() -> claimTogether(receiver, now, ready, start));
            assertTrue(ready.await(5, TimeUnit.SECONDS));
            start.countDown();
            Optional<Work> first = one.get(10, TimeUnit.SECONDS);
            Optional<Work> second = two.get(10, TimeUnit.SECONDS);
            assertNotEquals(first.isPresent(), second.isPresent());
            claimed = first.orElseGet(second::orElseThrow);
        }

        var later = tx.execute(status -> repository.claim(receiver, now.plusSeconds(61), now.plusSeconds(121), 6)
                .orElseThrow());
        assertEquals(claimed.eventId(), later.eventId());
        assertArrayEquals(claimed.body(), later.body());
        assertEquals(2, later.attempt());
        tx.executeWithoutResult(status -> repository.finish(claimed, "DEAD", null, "HTTP_REJECTED", 403, now));
        tx.executeWithoutResult(status -> repository.finish(later, "DELIVERED", null, "ACKNOWLEDGED", 204,
                now.plusSeconds(62)));
        var attempts = repository.attempts(id, Integer.MAX_VALUE, 10);
        assertEquals("ACKNOWLEDGED", attempts.get(0).outcome());
        assertEquals("LEASE_EXPIRED", attempts.get(1).outcome());
    }

    @Test
    void deadLetterRetryRetainsHistoryAndIsBoundToItsOriginalReceiver() {
        var tx = new TransactionTemplate(manager);
        String receiver = UUID.randomUUID().toString();
        Instant now = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MILLIS);
        long id = seed(tx, receiver, now);
        var first = tx.execute(status -> repository.claim(receiver, now, now.plusSeconds(60), 1).orElseThrow());
        tx.executeWithoutResult(status -> repository.claim(receiver, now.plusSeconds(61), now.plusSeconds(121), 1));
        assertEquals(Boolean.FALSE, tx.execute(status -> repository.retry(id, "different-receiver", now.plusSeconds(62))));
        assertEquals(Boolean.TRUE, tx.execute(status -> repository.retry(id, receiver, now.plusSeconds(62))));
        assertEquals(Boolean.FALSE, tx.execute(status -> repository.retry(id, receiver, now.plusSeconds(62))));
        var second = tx.execute(status -> repository.claim(receiver, now.plusSeconds(62), now.plusSeconds(122), 1)
                .orElseThrow());
        assertEquals(first.eventId(), second.eventId());
        assertEquals(1, second.cycleAttempt());
        assertEquals(2, second.attempt());
        assertEquals(2, repository.attempts(id, Integer.MAX_VALUE, 10).size());
    }

    @Test
    void workerRetriesATransientFailureWithTheSameIdAndBody() throws Exception {
        var config = new PaymentWebhookConfiguration(true, "https://hooks-" + UUID.randomUUID() + ".fixture.test/payment",
                "8.8.8.8", "fixture", testKeyMaterial(), "", "");
        String receiver = config.receiver().orElseThrow().key();
        var deliveryTransport = mock(PaymentWebhookTransport.class);
        when(deliveryTransport.send(anyString(), any(byte[].class), any(Instant.class))).thenReturn(503, 204);
        var subject = new PaymentWebhookWorker(repository, config, deliveryTransport, manager);
        var now = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MILLIS);
        long id = seed(new TransactionTemplate(manager), receiver, now);

        assertTrue(subject.dispatchNext(now));
        var first = repository.list(Long.MAX_VALUE, 100).stream().filter(item -> item.id() == id).findFirst().orElseThrow();
        assertEquals("PENDING", first.status());
        assertFalse(subject.dispatchNext(first.nextAttemptAt().minusMillis(1)));
        assertTrue(subject.dispatchNext(first.nextAttemptAt().plusMillis(1)));
        var attempts = repository.attempts(id, Integer.MAX_VALUE, 10);
        assertEquals("ACKNOWLEDGED", attempts.get(0).outcome());
        assertEquals("HTTP_REJECTED", attempts.get(1).outcome());
        assertEquals(503, attempts.get(1).httpStatus());
        verify(deliveryTransport, times(2)).send(eq(first.eventId()), aryEq(new byte[]{'{', '}'}), any(Instant.class));
    }

    @Test
    void anonymousCallerCannotReadWebhookHistory() throws Exception {
        http.perform(get("/api/v1/admin/payments/webhooks/deliveries")).andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "USER")
    void ordinaryUserCannotReadOrWriteWebhookOperations() throws Exception {
        http.perform(get("/api/v1/admin/payments/webhooks/deliveries")).andExpect(status().isForbidden());
        http.perform(post("/api/v1/admin/payments/webhooks/test")).andExpect(status().isForbidden());
        http.perform(post("/api/v1/admin/payments/webhooks/deliveries/1/retry")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminReceivesSanitizedWebhookHistory() throws Exception {
        http.perform(get("/api/v1/admin/payments/webhooks/deliveries"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.enabled").value(true))
                .andExpect(jsonPath("$.data.deliveries").isArray());
    }

    private long count(String id) {
        return repository.list(Long.MAX_VALUE, 100).stream().filter(row -> row.paymentId().equals(id)).count();
    }

    private long seed(TransactionTemplate tx, String receiver, Instant now) {
        return tx.execute(status -> repository.enqueue(UUID.randomUUID().toString(), receiver, "qa-" + UUID.randomUUID(),
                "webhook.test", "{}", false, now));
    }

    private Optional<Work> claimTogether(String receiver, Instant now, CountDownLatch ready, CountDownLatch start)
            throws InterruptedException {
        ready.countDown();
        if (!start.await(5, TimeUnit.SECONDS)) {
            throw new AssertionError("Timed out waiting for both webhook workers");
        }
        return new TransactionTemplate(manager).execute(status -> repository.claim(receiver, now, now.plusSeconds(60), 6));
    }

    private static String testKeyMaterial() {
        return Base64.getEncoder().encodeToString(new byte[32]);
    }
}
