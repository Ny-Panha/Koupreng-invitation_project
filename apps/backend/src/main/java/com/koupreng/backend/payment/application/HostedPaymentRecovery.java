package com.koupreng.backend.payment.application;

import com.koupreng.backend.payment.api.dto.PaymentHistoryResponse;
import com.koupreng.backend.payment.api.dto.PaymentRecoveryRequest;
import com.koupreng.backend.payment.domain.PaymentEvidence;
import com.koupreng.backend.payment.domain.PaymentStatus;
import com.koupreng.backend.payment.infrastructure.persistence.HostedPaymentIntents;
import com.koupreng.backend.payment.infrastructure.persistence.PaymentEvidenceRepository;
import com.koupreng.backend.shared.exception.ApiException;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class HostedPaymentRecovery {
    private final PaymentHistoryService history;
    private final HostedPaymentIntents intents;
    private final PaymentEvidenceRepository evidence;

    public HostedPaymentRecovery(PaymentHistoryService history, HostedPaymentIntents intents,
            PaymentEvidenceRepository evidence) {
        this.history = history;
        this.intents = intents;
        this.evidence = evidence;
    }

    @Transactional
    public State submit(Authentication authentication, String code, PaymentRecoveryRequest request) {
        var order = history.getOwned(authentication, code);
        if (order.getStatus() == PaymentStatus.PAID) return State.PAID;
        if (!HostedAbaCheckout.PROVIDER.equals(order.getProvider()) || intents.find(order.getOrderCode()).isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, "PAYMENT_LOOKUP_UNAVAILABLE", "Lookup is unavailable for this order");
        }
        intents.storeLookup(order.getOrderCode(), request.transactionId(), request.approvalCode());
        return State.WAITING_FOR_EVIDENCE;
    }

    @Transactional(readOnly = true)
    public State get(Authentication authentication, String code) {
        var order = history.getOwned(authentication, code);
        if (order.getStatus() == PaymentStatus.PAID) return State.PAID;
        var intent = intents.find(order.getOrderCode()).orElse(null);
        if (intent == null) return State.UNAVAILABLE;
        if (intent.transactionId() == null) return State.READY;
        return evidence.findById(intent.transactionId()).filter(record -> matches(order, intent, record)).isPresent()
                ? State.EVIDENCE_RECEIVED : State.WAITING_FOR_EVIDENCE;
    }

    private boolean matches(PaymentHistoryResponse order, HostedPaymentIntents.Intent intent, PaymentEvidence record) {
        var bankMinute = record.getBankTransactionAt();
        return record.isTrusted() && bankMinute != null && !"PAID".equals(record.getOutcome())
                && (record.getOrderCode() == null || record.getOrderCode().equals(order.getOrderCode()))
                && HostedAbaCheckout.MERCHANT.equalsIgnoreCase(record.getReportedMerchant())
                && order.getCurrency().equals(record.getCurrency()) && order.getAmount().compareTo(record.getAmount()) == 0
                && Objects.equals(intent.approvalCode(), record.getApprovalCode())
                && record.getPayerName() != null && record.getPayerLast3() != null
                && intent.fingerprint().equals(HostedAbaCheckout.payerFingerprint(record.getPayerName(), record.getPayerLast3(),
                    record.getAmount(), record.getCurrency()))
                && intent.createdAt().isBefore(bankMinute.plusSeconds(60)) && intent.expiresAt().isAfter(bankMinute)
                && (record.getRemark() == null || record.getRemark().equals(order.getPaymentNote()));
    }

    public enum State { UNAVAILABLE, READY, WAITING_FOR_EVIDENCE, EVIDENCE_RECEIVED, PAID }
}
