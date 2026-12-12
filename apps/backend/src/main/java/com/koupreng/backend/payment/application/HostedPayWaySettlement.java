package com.koupreng.backend.payment.application;

import com.koupreng.backend.payment.domain.PaymentEvidence;
import com.koupreng.backend.payment.infrastructure.persistence.HostedPaymentIntents;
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
    private final HostedPaymentIntents intents;

    public HostedPayWaySettlement(HostedAbaCheckout checkout, PaymentEvidenceService evidence,
            SubscriptionService subscriptions, TemplatePaymentService templates,
            SubscriptionRepository subscriptionOrders, TemplatePaymentOrderRepository templateOrders,
            HostedPaymentIntents intents) {
        this.checkout = checkout;
        this.evidence = evidence;
        this.subscriptions = subscriptions;
        this.templates = templates;
        this.subscriptionOrders = subscriptionOrders;
        this.templateOrders = templateOrders;
        this.intents = intents;
    }

    public boolean collectsUnreferencedAlerts() {
        return checkout.enabled();
    }

    @Transactional
    public SubscriptionPaymentDetectionResponse collectUnreferenced(TelegramDetectSubscriptionPaymentRequest request) {
        var alert = PayWaySubscriptionAlert.parseEvidence(request.getRawMessage(), request.getMerchantMessageAt(), Instant.now())
                .filter(parsed -> parsed.reference() == null && parsed.matchesReportedFields(request))
                .orElse(null);
        if (!evidence.trustedAlert(request)) {
            return SubscriptionPaymentDetectionResponse.builder().status(SubscriptionPaymentDetectionStatus.UNMATCHED).build();
        }
        if (alert == null && !"USD".equals(request.getDetectedCurrency()) && !"KHR".equals(request.getDetectedCurrency())) {
            return SubscriptionPaymentDetectionResponse.builder().status(SubscriptionPaymentDetectionStatus.UNMATCHED).build();
        }
        PaymentEvidence record = alert == null
                ? evidence.record(request.getPaywayTransactionId(), request.getDetectedAmount(), request.getDetectedCurrency(),
                    request.getTelegramChatId(), request.getTelegramMessageId(), request.getTelegramSenderId(), false,
                    request.getMerchantMessageAt(), request.getPayerName(), request.getPayerAccountLast3(),
                    request.getPaywayApprovalCode(), request.getRemark())
                : evidence.recordOriginal(request, alert);
        if ("PAID".equals(record.getOutcome())) {
            return SubscriptionPaymentDetectionResponse.builder().status(SubscriptionPaymentDetectionStatus.ALREADY_PROCESSED).build();
        }
        if ("RECEIVED".equals(record.getOutcome())) {
            int candidates = alert != null && HostedAbaCheckout.MERCHANT.equalsIgnoreCase(alert.merchant())
                    ? intents.countCandidates(fingerprint(alert), alert.bankMinute()) : 0;
            record.setOutcome(candidates == 1 ? "MATCHED_UNVERIFIED" : "REVIEW_REQUIRED");
        }
        return SubscriptionPaymentDetectionResponse.builder().status(SubscriptionPaymentDetectionStatus.REVIEW_REQUIRED)
                .amount(record.getAmount()).currency(record.getCurrency()).build();
    }

    @Transactional(isolation = org.springframework.transaction.annotation.Isolation.READ_COMMITTED)
    public SubscriptionPaymentDetectionResponse process(String code, TelegramDetectSubscriptionPaymentRequest request) {
        Instant now = Instant.now();
        // Check the bank time against the original post time. A retry can arrive later while the order is still open.
        var alert = PayWaySubscriptionAlert.parseEvidence(request.getRawMessage(), request.getMerchantMessageAt(), now)
                .filter(parsed -> request.getRemark().equals(parsed.reference()))
                .filter(parsed -> code.equals(request.getDetectedOrderCode()))
                .filter(parsed -> parsed.matchesReportedFields(request)).orElse(null);

        if (alert == null || !evidence.trustedAlert(request)) {
            return SubscriptionPaymentDetectionResponse.builder().status(SubscriptionPaymentDetectionStatus.REVIEW_REQUIRED)
                    .orderCode(code).build();
        }
        boolean subscription = code.startsWith("SUB");
        boolean eligible = checkout.telegramAutoSettlement()
                && HostedAbaCheckout.MERCHANT.equalsIgnoreCase(alert.merchant())
                && HostedAbaCheckout.CURRENCY.equals(alert.currency())
                && intents.find(code).map(intent -> intent.fingerprint().equals(fingerprint(alert))).orElse(true)
                && (subscription ? subscriptionOrders.findForUpdateByOrderCode(code).isPresent()
                    : templateOrders.findForUpdateByOrderCode(code).isPresent());
        PaymentEvidence record = evidence.recordOriginal(request, alert);
        var result = SubscriptionPaymentDetectionStatus.REVIEW_REQUIRED;
        if ("PAID".equals(record.getOutcome())) {
            result = SubscriptionPaymentDetectionStatus.ALREADY_PROCESSED;
        } else if ("RECEIVED".equals(record.getOutcome())) {
            boolean settled = eligible && record.isTrusted()
                    && (subscription ? subscriptions.settleHostedPayWay(code, alert, record, now)
                        : templates.settleHostedPayWay(code, alert, record, now));
            if (settled) {
                result = SubscriptionPaymentDetectionStatus.PAID;
            } else {
                record.setOutcome("REVIEW_REQUIRED");
            }
        }
        return SubscriptionPaymentDetectionResponse.builder().status(result).orderCode(code)
                .amount(record.getAmount()).currency(record.getCurrency()).build();
    }

    private static String fingerprint(PayWaySubscriptionAlert alert) {
        return HostedAbaCheckout.payerFingerprint(alert.payer(), alert.suffix(), alert.amount(), alert.currency());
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
