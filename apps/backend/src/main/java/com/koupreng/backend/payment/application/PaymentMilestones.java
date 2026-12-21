package com.koupreng.backend.payment.application;

import com.koupreng.backend.payment.application.webhook.PaymentWebhookEvent;
import com.koupreng.backend.payment.application.webhook.PaymentWebhookEvent.Type;
import com.koupreng.backend.payment.domain.TemplatePaymentOrder;
import com.koupreng.backend.subscription.domain.Subscription;
import java.math.BigDecimal;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

@Component
public class PaymentMilestones {
    private final ApplicationEventPublisher events;

    public PaymentMilestones(ApplicationEventPublisher events) {
        this.events = events;
    }

    public void publish(TemplatePaymentOrder order, Type type, String status) {
        publish(order.getOrderCode(), order.getProvider(), order.getAmount(), order.getCurrency(), type, status);
    }

    public void publish(Subscription order, Type type, String status) {
        publish(order.getOrderCode(), order.getProvider(), order.getAmount(), order.getCurrency(), type, status);
    }

    private void publish(String code, String provider, BigDecimal amount, String currency, Type type, String status) {
        if (code != null && provider != null && amount != null && currency != null) {
            events.publishEvent(new PaymentWebhookEvent(type, code, code, provider, amount, currency, status,
                    !TemplatePaymentOrder.PROVIDER_ABA_PAYWAY_DYNAMIC_QR_SANDBOX.equals(provider)));
        }
    }
}
