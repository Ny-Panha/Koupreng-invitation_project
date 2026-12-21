package com.koupreng.backend.payment.infrastructure.webhook;

import com.koupreng.backend.payment.infrastructure.persistence.PaymentWebhookRepository;
import com.koupreng.backend.payment.infrastructure.persistence.PaymentWebhookRepository.Work;
import com.koupreng.backend.payment.infrastructure.webhook.PaymentWebhookConfiguration.Receiver;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import java.io.IOException;
import java.time.Instant;
import java.util.concurrent.ThreadLocalRandom;

@Component
@ConditionalOnProperty(name = "KOUPRENG_PAY_WEBHOOK_ENABLED", havingValue = "true")
public class PaymentWebhookWorker {
    static final int MAX_ATTEMPTS = 6;
    private static final int BATCH_SIZE = 4;
    private final PaymentWebhookRepository repository;
    private final PaymentWebhookConfiguration configuration;
    private final PaymentWebhookTransport transport;
    private final TransactionTemplate transaction;

    public PaymentWebhookWorker(PaymentWebhookRepository repository, PaymentWebhookConfiguration configuration,
                                PaymentWebhookTransport transport, PlatformTransactionManager manager) {
        this.repository = repository;
        this.configuration = configuration;
        this.transport = transport;
        this.transaction = new TransactionTemplate(manager);
        this.transaction.setIsolationLevel(TransactionDefinition.ISOLATION_READ_COMMITTED);
    }

    @Scheduled(fixedDelay = 5000, initialDelay = 5000, scheduler = "paymentWebhookScheduler")
    public void dispatch() {
        for (int index = 0; index < BATCH_SIZE && !Thread.currentThread().isInterrupted(); index++) {
            if (!dispatchNext(Instant.now())) {
                return;
            }
        }
    }

    boolean dispatchNext(Instant now) {
        var receiver = configuration.receiver();
        if (receiver.isEmpty()) {
            return false;
        }
        String receiverKey = receiver.map(Receiver::key).orElseThrow();
        Work work = transaction.execute(ignored -> repository.claim(receiverKey, now, now.plusSeconds(60), MAX_ATTEMPTS)
                .orElse(null));
        if (work == null) {
            return false;
        }

        Integer status = null;
        try {
            status = transport.send(work.eventId(), work.body(), now);
        } catch (IOException ignored) {
            // Store a normalized transport failure. Receiver content and signing material never enter history.
        }
        Integer httpStatus = status;
        Instant finished = Instant.now();
        Result result = classify(httpStatus, work.cycleAttempt(), finished);
        transaction.executeWithoutResult(ignored -> repository.finish(work, result.status(), result.nextAttempt(),
                result.outcome(), httpStatus, finished));
        return true;
    }

    static Result classify(Integer status, int attempt, Instant now) {
        if (status != null && status >= 200 && status < 300) {
            return new Result("DELIVERED", "ACKNOWLEDGED", null);
        }
        String outcome = status == null ? "TRANSPORT_ERROR" : "HTTP_REJECTED";
        boolean temporary = status == null || status == 408 || status == 425 || status == 429 || status >= 500;
        if (!temporary || attempt >= MAX_ATTEMPTS) {
            return new Result("DEAD", outcome, null);
        }
        long base = 30L << (attempt - 1);
        long jitter = ThreadLocalRandom.current().nextLong(base / 4 + 1);
        return new Result("PENDING", outcome, now.plusSeconds(base + jitter));
    }

    record Result(String status, String outcome, Instant nextAttempt) { }

    @Configuration(proxyBeanMethods = false)
    @ConditionalOnProperty(name = "KOUPRENG_PAY_WEBHOOK_ENABLED", havingValue = "true")
    static class Scheduling {
        @Bean(defaultCandidate = false)
        ThreadPoolTaskScheduler paymentWebhookScheduler() {
            var scheduler = new ThreadPoolTaskScheduler();
            scheduler.setThreadNamePrefix("pay-webhook-");
            scheduler.setWaitForTasksToCompleteOnShutdown(true);
            scheduler.setAwaitTerminationSeconds(12);
            return scheduler;
        }
    }
}
