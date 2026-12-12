package com.koupreng.backend.payment.application;

import com.koupreng.backend.payment.domain.PaymentEvidence;
import com.koupreng.backend.payment.infrastructure.persistence.TemplatePaymentOrderRepository;
import com.koupreng.backend.subscription.api.dto.SubscriptionPaymentDetectionResponse;
import com.koupreng.backend.subscription.api.dto.TelegramDetectSubscriptionPaymentRequest;
import com.koupreng.backend.subscription.application.PayWaySubscriptionAlert;
import com.koupreng.backend.subscription.application.SubscriptionService;
import com.koupreng.backend.subscription.domain.SubscriptionPaymentDetectionStatus;
import com.koupreng.backend.subscription.infrastructure.persistence.SubscriptionRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Objects;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class HostedPayWaySettlement {
    private final HostedAbaCheckout checkout;
    private final PaymentEvidenceService evidence;
    private final SubscriptionService subscriptions;
    private final TemplatePaymentService templates;
    private final SubscriptionRepository subscriptionOrders;
    private final TemplatePaymentOrderRepository templateOrders;

    public HostedPayWaySettlement(HostedAbaCheckout checkout, PaymentEvidenceService evidence,
            SubscriptionService subscriptions, TemplatePaymentService templates,
            SubscriptionRepository subscriptionOrders, TemplatePaymentOrderRepository templateOrders) {
        this.checkout = checkout;
        this.evidence = evidence;
        this.subscriptions = subscriptions;
        this.templates = templates;
        this.subscriptionOrders = subscriptionOrders;
        this.templateOrders = templateOrders;
    }

    @Transactional(isolation = org.springframework.transaction.annotation.Isolation.READ_COMMITTED)
    public SubscriptionPaymentDetectionResponse process(String code, TelegramDetectSubscriptionPaymentRequest request) {
        Instant now = Instant.now();
        var alert = PayWaySubscriptionAlert.parse(request.getRawMessage(), request.getMerchantMessageAt(), now)
                .filter(parsed -> request.getRemark().equals(parsed.reference()))
                .filter(parsed -> code.equals(request.getDetectedOrderCode()))
                .filter(parsed -> HostedAbaCheckout.MERCHANT.equalsIgnoreCase(parsed.merchant()))
                .filter(parsed -> HostedAbaCheckout.CURRENCY.equals(parsed.currency()))
                .filter(parsed -> parsed.amount().signum() > 0 && parsed.amount().compareTo(request.getDetectedAmount()) == 0)
                .filter(parsed -> parsed.currency().equals(request.getDetectedCurrency()))
                .filter(parsed -> parsed.transactionId().equals(request.getPaywayTransactionId()))
                .filter(parsed -> parsed.approvalCode().equals(request.getPaywayApprovalCode()))
                .filter(parsed -> parsed.suffix().equals(request.getPayerAccountLast3()));

        if (!"USD".equals(request.getDetectedCurrency()) && !"KHR".equals(request.getDetectedCurrency())) {
            return SubscriptionPaymentDetectionResponse.builder().status(SubscriptionPaymentDetectionStatus.REVIEW_REQUIRED)
                    .orderCode(code).build();
        }
        boolean subscription = code.startsWith("SUB");
        boolean eligible = checkout.telegramAutoSettlement() && alert.isPresent()
                && (subscription ? subscriptionOrders.findForUpdateByOrderCode(code).isPresent()
                    : templateOrders.findForUpdateByOrderCode(code).isPresent());
        PaymentEvidence record = evidence.record(request.getPaywayTransactionId(), request.getDetectedAmount(),
                request.getDetectedCurrency(), request.getTelegramChatId(), request.getTelegramMessageId(),
                request.getTelegramSenderId(), request.isTrustedMerchantAlert(), request.getMerchantMessageAt(),
                null, request.getPayerAccountLast3(), request.getPaywayApprovalCode(), null);
        var result = SubscriptionPaymentDetectionStatus.REVIEW_REQUIRED;
        if ("PAID".equals(record.getOutcome())) {
            result = SubscriptionPaymentDetectionStatus.ALREADY_PROCESSED;
        } else if ("RECEIVED".equals(record.getOutcome())) {
            boolean settled = eligible && record.isTrusted()
                    && (subscription ? subscriptions.settleHostedPayWay(code, alert.orElseThrow(), record, now)
                        : templates.settleHostedPayWay(code, alert.get(), record, now));
            if (settled) {
                result = SubscriptionPaymentDetectionStatus.PAID;
            } else {
                record.setOutcome("REVIEW_REQUIRED");
            }
        }
        return SubscriptionPaymentDetectionResponse.builder().status(result).orderCode(code)
                .amount(record.getAmount()).currency(record.getCurrency()).build();
    }

    public static boolean matches(PayWaySubscriptionAlert alert, String provider, String reference, BigDecimal amount,
            String currency, Instant createdAt, Instant expiresAt, Instant now) {
        return HostedAbaCheckout.PROVIDER.equals(provider) && Objects.equals(reference, alert.reference())
                && amount.compareTo(alert.amount()) == 0 && currency.equals(alert.currency())
                && createdAt != null && expiresAt != null && expiresAt.isAfter(now)
                && alert.bankMinute().plusSeconds(60).isAfter(createdAt)
                && !alert.bankMinute().isAfter(now) && alert.bankMinute().isBefore(expiresAt);
    }
}
