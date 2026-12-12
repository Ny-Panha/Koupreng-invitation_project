package com.koupreng.backend.payment.application.webhook;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.koupreng.backend.payment.infrastructure.persistence.PaymentWebhookRepository;
import com.koupreng.backend.payment.infrastructure.webhook.PaymentWebhookConfiguration;
import com.koupreng.backend.payment.infrastructure.webhook.PaymentWebhookConfiguration.Receiver;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.Instant;
import java.util.UUID;

@Component
public class PaymentWebhookOutbox {
    private final PaymentWebhookConfiguration configuration;
    private final PaymentWebhookRepository repository;
    private final ObjectMapper mapper;

    public PaymentWebhookOutbox(PaymentWebhookConfiguration configuration, PaymentWebhookRepository repository,
                                ObjectMapper mapper) {
        this.configuration = configuration;
        this.repository = repository;
        this.mapper = mapper;
    }

    @TransactionalEventListener(phase = TransactionPhase.BEFORE_COMMIT)
    public void persist(PaymentWebhookEvent event) {
        configuration.receiver().ifPresent(receiver -> enqueue(event, receiver));
    }

    long enqueue(PaymentWebhookEvent event, Receiver receiver) {
        String id = UUID.randomUUID().toString();
        var data = new Data(event.paymentId(), event.orderCode(), event.provider(), event.amount().toPlainString(),
                event.currency(), event.status());
        var body = new Payload(id, event.type().value(), "1", event.livemode(), data);
        try {
            return repository.enqueue(id, receiver.key(), event.paymentId(), event.type().value(),
                    mapper.writeValueAsString(body), event.livemode(), Instant.now());
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Could not serialize the KoupReng Pay webhook", ex);
        }
    }

    private record Payload(String id, String type, String apiVersion, boolean livemode, Data data) { }

    private record Data(String paymentId, String orderCode, String provider, String amount, String currency,
                        String status) { }
}
