package com.koupreng.backend.subscription.api.dto;

import com.koupreng.backend.subscription.domain.Subscription;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SubscriptionResponse {

    private Long id;
    private SubscriptionPackageResponse packagePlan;
    private Instant startDate;
    private Instant endDate;
    private String orderCode;
    private BigDecimal amount;
    private String currency;
    private String provider;
    private String paymentStatus;
    private String status;
    private String source;
    private boolean active;
    private String paymentLink;
    private String paymentUrl;
    private String checkoutUrl;
    private String merchantName;
    private String paymentNote;
    private String payerName;
    private String payerAccountLast3;
    private Instant expiresAt;
    private Instant paymentDetectedAt;
    private String message;
    private Instant createdAt;

    public static SubscriptionResponse from(Subscription subscription, String message) {
        return SubscriptionResponse.builder()
                .id(subscription.getId())
                .packagePlan(subscription.getSubscriptionPackage() == null
                        ? null
                        : SubscriptionPackageResponse.from(subscription.getSubscriptionPackage()))
                .startDate(subscription.getStartDate())
                .endDate(subscription.getEndDate())
                .orderCode(subscription.getOrderCode())
                .amount(subscription.getAmount())
                .currency(subscription.getCurrency())
                .provider(subscription.getProvider())
                .paymentStatus(subscription.getPaymentStatus())
                .status(subscription.getStatus())
                .source("DEMO_ADMIN_GRANT".equals(subscription.getConfirmSource())
                        ? "DEMO_ADMIN_GRANT"
                        : "ADMIN_GRANT".equals(subscription.getConfirmSource()) || "ADMIN_GRANT".equals(subscription.getGrantSource())
                            ? "ADMIN_GRANT" : "SUBSCRIPTION_ORDER")
                .active(subscription.isActive())
                .paymentLink(subscription.getPaymentLink())
                .paymentUrl(subscription.getPaymentLink())
                .checkoutUrl(subscription.getPaymentLink())
                .merchantName(com.koupreng.backend.payment.application.HostedAbaCheckout.merchantFor(subscription.getProvider()))
                .paymentNote(subscription.getPaymentNote())
                .payerName(subscription.getPayerName())
                .payerAccountLast3(subscription.getPayerAccountLast3())
                .expiresAt(subscription.getPaymentExpiresAt())
                .paymentDetectedAt(subscription.getPaymentDetectedAt())
                .message(message)
                .createdAt(subscription.getCreatedAt())
                .build();
    }
}
