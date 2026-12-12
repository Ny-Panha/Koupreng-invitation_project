package com.koupreng.backend.payment.infrastructure;

import com.koupreng.backend.payment.application.HostedAbaCheckout;
import com.koupreng.backend.payment.application.PaymentMilestones;
import com.koupreng.backend.payment.application.webhook.PaymentWebhookEvent.Type;
import com.koupreng.backend.payment.domain.PaymentStatus;
import com.koupreng.backend.payment.infrastructure.persistence.TemplatePaymentOrderRepository;
import com.koupreng.backend.subscription.infrastructure.persistence.SubscriptionRepository;
import java.time.Instant;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Component
public class PaymentExpirationWorker {
    private static final PageRequest HOSTED_BATCH = PageRequest.of(0, 50);
    private final TemplatePaymentOrderRepository templates;
    private final SubscriptionRepository subscriptions;
    private final PaymentMilestones milestones;

    public PaymentExpirationWorker(TemplatePaymentOrderRepository templates, SubscriptionRepository subscriptions,
            PaymentMilestones milestones) {
        this.templates = templates;
        this.subscriptions = subscriptions;
        this.milestones = milestones;
    }

    @Scheduled(fixedDelayString = "${app.payment.expiration-sweep-ms:60000}", initialDelay = 60000)
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void expirePendingOrders() {
        Instant now = Instant.now();
        String provider = HostedAbaCheckout.PROVIDER;
        for (var order : subscriptions.findExpiredHosted(provider, now, HOSTED_BATCH)) {
            order.setStatus("EXPIRED");
            order.setPaymentStatus("EXPIRED");
            milestones.publish(order, Type.PAYMENT_EXPIRED, "EXPIRED");
        }
        for (var order : templates.findExpiredHosted(provider, now, HOSTED_BATCH)) {
            order.setStatus(PaymentStatus.EXPIRED);
            milestones.publish(order, Type.PAYMENT_EXPIRED, "EXPIRED");
        }
        subscriptions.expirePendingPayments(now, provider);
        templates.expirePendingPayments(now, provider);
    }
}
