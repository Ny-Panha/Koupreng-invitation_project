package com.koupreng.backend.payment.application.webhook;

import com.koupreng.backend.audit.application.AuditLogService;
import com.koupreng.backend.payment.infrastructure.persistence.PaymentWebhookRepository;
import com.koupreng.backend.payment.infrastructure.webhook.PaymentWebhookConfiguration;
import com.koupreng.backend.payment.infrastructure.webhook.PaymentWebhookConfiguration.Receiver;
import com.koupreng.backend.shared.exception.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class PaymentWebhookAdministration {
    private final PaymentWebhookConfiguration configuration;
    private final PaymentWebhookRepository repository;
    private final PaymentWebhookOutbox outbox;
    private final AuditLogService audit;

    public PaymentWebhookAdministration(PaymentWebhookConfiguration configuration, PaymentWebhookRepository repository,
                                       PaymentWebhookOutbox outbox, AuditLogService audit) {
        this.configuration = configuration;
        this.repository = repository;
        this.outbox = outbox;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public History history(long beforeId) {
        String receiverKey = configuration.receiver().map(Receiver::key).orElse(null);
        List<Delivery> deliveries = repository.list(beforeId, 50).stream()
                .map(row -> new Delivery(row.id(), row.eventId(), row.paymentId(), row.type(), row.livemode(),
                        row.status(), row.attempts(), row.nextAttemptAt(), row.createdAt(), row.updatedAt(),
                        row.receiverKey().equals(receiverKey)))
                .toList();
        return new History(receiverKey != null, deliveries);
    }

    @Transactional(readOnly = true)
    public List<Attempt> attempts(long id, int beforeAttempt) {
        return repository.attempts(id, beforeAttempt, 50).stream()
                .map(row -> new Attempt(row.number(), row.startedAt(), row.finishedAt(), row.outcome(), row.httpStatus()))
                .toList();
    }

    @Transactional
    public Queued retry(long id, Authentication actor, HttpServletRequest request) {
        if (!repository.retry(id, receiver().key(), Instant.now())) {
            throw new ApiException(HttpStatus.CONFLICT, "WEBHOOK_RETRY_UNAVAILABLE",
                    "Only a dead delivery for the current receiver can be retried");
        }
        audit.logAdminAction(actor, "PAYMENT_WEBHOOK_RETRY", "PAYMENT_WEBHOOK", id,
                "Queued a payment webhook retry", request, null);
        return new Queued(id);
    }

    @Transactional
    public Queued test(Authentication actor, HttpServletRequest request) {
        var receiver = receiver();
        String reference = "test-" + UUID.randomUUID();
        long id = outbox.enqueue(new PaymentWebhookEvent(PaymentWebhookEvent.Type.WEBHOOK_TEST, reference, reference,
                "MOCK", new BigDecimal("0.00"), "USD", "TEST", false), receiver);
        audit.logAdminAction(actor, "PAYMENT_WEBHOOK_TEST", "PAYMENT_WEBHOOK", id,
                "Queued a nonfinancial test webhook", request, null);
        return new Queued(id);
    }

    private Receiver receiver() {
        return configuration.receiver().orElseThrow(() -> new ApiException(HttpStatus.CONFLICT,
                "WEBHOOK_DISABLED", "KoupReng Pay webhook delivery is disabled"));
    }

    public record History(boolean enabled, List<Delivery> deliveries) { }
    public record Delivery(long id, String eventId, String paymentId, String type, boolean livemode, String status,
                           int attempts, Instant nextAttemptAt, Instant createdAt, Instant updatedAt,
                           boolean currentReceiver) { }
    public record Attempt(int number, Instant startedAt, Instant finishedAt, String outcome, Integer httpStatus) { }
    public record Queued(long id) { }
}
