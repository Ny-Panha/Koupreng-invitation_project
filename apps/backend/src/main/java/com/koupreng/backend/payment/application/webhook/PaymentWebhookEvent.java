package com.koupreng.backend.payment.application.webhook;

import java.math.BigDecimal;

/** A committed payment milestone contains only data intended for the configured receiver. */
public record PaymentWebhookEvent(Type type, String paymentId, String orderCode, String provider,
                                  BigDecimal amount, String currency, String status, boolean livemode) {

    public enum Type {
        PAYMENT_CREATED("payment.created"),
        PAYMENT_PENDING("payment.pending"),
        PAYMENT_DETECTED("payment.detected"),
        PAYMENT_VERIFYING("payment.verifying"),
        PAYMENT_COMPLETED("payment.completed"),
        PAYMENT_EXPIRED("payment.expired"),
        PAYMENT_FAILED("payment.failed"),
        PAYMENT_REVIEW_REQUIRED("payment.review_required"),
        SUBSCRIPTION_ACTIVATED("subscription.activated"),
        TEMPLATE_ACCESS_GRANTED("template.access_granted"),
        WEBHOOK_TEST("webhook.test");

        private final String value;

        Type(String value) {
            this.value = value;
        }

        public String value() {
            return value;
        }
    }
}
