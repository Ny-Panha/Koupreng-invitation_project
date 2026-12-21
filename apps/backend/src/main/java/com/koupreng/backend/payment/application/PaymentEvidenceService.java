package com.koupreng.backend.payment.application;

import com.koupreng.backend.payment.api.dto.BankRecordVerification;
import com.koupreng.backend.payment.domain.PaymentEvidence;
import com.koupreng.backend.payment.infrastructure.config.PaymentProperties;
import com.koupreng.backend.payment.infrastructure.persistence.PaymentEvidenceRepository;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.subscription.api.dto.TelegramDetectSubscriptionPaymentRequest;
import com.koupreng.backend.subscription.application.PayWaySubscriptionAlert;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Arrays;

@Service
@Transactional(propagation = Propagation.MANDATORY)
public class PaymentEvidenceService {
    private final PaymentEvidenceRepository repository;
    private final PaymentProperties properties;

    public PaymentEvidenceService(PaymentEvidenceRepository repository, PaymentProperties properties) {
        this.repository = repository;
        this.properties = properties;
    }

    public PaymentEvidence record(String transactionId, BigDecimal amount, String currency,
            String chatId, String messageId, String senderId, boolean original,
            Instant messageAt, String payerName, String last3, String approval, String remark) {
        String id = requireTransactionId(transactionId);
        repository.reserve(id, amount, currency, Instant.now());
        PaymentEvidence evidence = repository.lock(id).orElseThrow();
        if (!"RECEIVED".equals(evidence.getOutcome())) return evidence;
        evidence.setChatId(chatId);
        evidence.setMessageId(messageId);
        evidence.setSenderId(senderId);
        evidence.setMerchantMessageAt(messageAt);
        evidence.setPayerName(payerName);
        evidence.setPayerLast3(last3);
        evidence.setApprovalCode(approval);
        evidence.setRemark(remark);
        evidence.setTrusted(trustedAlert(original, chatId, senderId, messageId, messageAt));
        // Flush metadata now: the message unique key also rejects an altered replay.
        return repository.saveAndFlush(evidence);
    }

    public boolean trustedAlert(TelegramDetectSubscriptionPaymentRequest request) {
        return trustedAlert(request.isTrustedMerchantAlert(), request.getTelegramChatId(), request.getTelegramSenderId(),
                request.getTelegramMessageId(), request.getMerchantMessageAt());
    }

    public PaymentEvidence recordOriginal(TelegramDetectSubscriptionPaymentRequest request, PayWaySubscriptionAlert alert) {
        PaymentEvidence evidence = record(alert.transactionId(), alert.amount(), alert.currency(), request.getTelegramChatId(),
                request.getTelegramMessageId(), request.getTelegramSenderId(), true, request.getMerchantMessageAt(),
                alert.payer(), alert.suffix(), alert.approvalCode(), alert.reference());
        enrichOriginal(evidence, request, alert);
        return evidence;
    }

    public void enrichOriginal(PaymentEvidence evidence, TelegramDetectSubscriptionPaymentRequest request,
            PayWaySubscriptionAlert alert) {
        if (evidence.isTrusted() && evidence.getChatId() != null && evidence.getChatId().equals(request.getTelegramChatId())
                && evidence.getMessageId() != null && evidence.getMessageId().equals(request.getTelegramMessageId())
                && evidence.getAmount().compareTo(alert.amount()) == 0 && alert.currency().equals(evidence.getCurrency())
                && alert.approvalCode().equals(evidence.getApprovalCode()) && evidence.getBankTransactionAt() == null) {
            evidence.setReportedMerchant(alert.merchant());
            evidence.setBankTransactionAt(alert.bankMinute());
        }
    }

    private void claim(PaymentEvidence evidence, String orderCode, BigDecimal amount, String currency) {
        if (evidence.getVerificationMethod() == null || "PAID".equals(evidence.getOutcome())
                || evidence.getAmount().compareTo(amount) != 0 || !currency.equals(evidence.getCurrency())
                || (evidence.getOrderCode() != null && !orderCode.equals(evidence.getOrderCode()))) {
            throw new ApiException(HttpStatus.CONFLICT, "PAYMENT_EVIDENCE_CONFLICT",
                    "Merchant evidence is unavailable, conflicts with this order, or was already used");
        }
        evidence.setOrderCode(orderCode);
        evidence.setOutcome("PAID");
        repository.saveAndFlush(evidence);
    }

    public void claimTrustedPayWayAlert(PaymentEvidence evidence, String orderCode, BigDecimal amount, String currency) {
        claimTrustedPayWayAlert(evidence, orderCode, amount, currency, properties.getAba().getExpectedMerchant());
    }

    public void claimTrustedPayWayAlert(PaymentEvidence evidence, String orderCode, BigDecimal amount,
            String currency, String merchant) {
        if (!evidence.isTrusted() || !"RECEIVED".equals(evidence.getOutcome())) {
            throw new ApiException(HttpStatus.CONFLICT, "PAYMENT_EVIDENCE_CONFLICT",
                    "A new original PayWay merchant alert is required");
        }
        evidence.setVerificationMethod("PAYWAY_TELEGRAM");
        evidence.setVerifiedAt(Instant.now());
        evidence.setVerifiedBy("telegram-bot:" + evidence.getSenderId());
        evidence.setVerifiedMerchant(merchant);
        claim(evidence, orderCode, amount, currency);
    }

    public PaymentEvidence claimReviewedBankRecord(String transactionId, String orderCode, BigDecimal amount,
            String currency, String reviewer, BankRecordVerification bankRecord) {
        return claimReviewedBankRecord(transactionId, orderCode, amount, currency, reviewer, bankRecord, null);
    }

    public PaymentEvidence claimReviewedBankRecord(String transactionId, String orderCode, BigDecimal amount,
            String currency, String reviewer, BankRecordVerification bankRecord, String provider) {
        String expectedMerchant = HostedAbaCheckout.PROVIDER.equals(provider)
                ? HostedAbaCheckout.MERCHANT : properties.getAba().getExpectedMerchant();
        if (bankRecord == null || !bankRecord.successfulAndUnreversed() || !currency.equals(bankRecord.currency())
                || bankRecord.merchant() == null || bankRecord.merchant().length() > 120
                || !expectedMerchant.equalsIgnoreCase(bankRecord.merchant().strip())
                || bankRecord.notes() == null || bankRecord.notes().isBlank() || bankRecord.notes().length() > 280
                || reviewer == null || reviewer.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "BANK_RECORD_VERIFICATION_REQUIRED",
                    "Verify the official bank record, merchant, currency and settlement status before confirming");
        }
        String id = requireTransactionId(transactionId);
        repository.reserve(id, amount, currency, Instant.now());
        PaymentEvidence evidence = repository.lock(id).orElseThrow();
        if ("REVIEW_REQUIRED".equals(evidence.getOutcome()) && evidence.getChatId() == null) {
            throw new ApiException(HttpStatus.CONFLICT, "Historical transaction collision requires investigation");
        }
        evidence.setVerificationMethod("ADMIN_BANK_RECORD");
        evidence.setVerifiedAt(Instant.now());
        evidence.setVerifiedBy(reviewer);
        evidence.setVerifiedMerchant(expectedMerchant);
        evidence.setVerificationNotes(bankRecord.notes().strip());
        claim(evidence, orderCode, amount, currency);
        return evidence;
    }

    public void claimVerifiedProviderTransaction(String transactionId, String orderCode, BigDecimal amount, String currency) {
        String id = requireTransactionId(transactionId);
        repository.reserve(id, amount, currency, Instant.now());
        PaymentEvidence evidence = repository.lock(id).orElseThrow();
        evidence.setVerificationMethod("ABA_API");
        evidence.setVerifiedAt(Instant.now());
        claim(evidence, orderCode, amount, currency);
    }

    public static String requireTransactionId(String value) {
        if (value == null || !value.trim().matches("[A-Za-z0-9_-]{1,100}")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Real ABA transaction ID is required");
        }
        return value.trim();
    }

    private boolean allowed(String configured, String value) {
        return value != null && Arrays.stream(configured.split(",")).map(String::trim).anyMatch(value::equals);
    }

    private boolean trustedAlert(boolean original, String chatId, String senderId, String messageId, Instant messageAt) {
        return original && allowed(properties.getTelegramGroupIds(), chatId)
                && allowed(properties.getTelegramPaymentBotIds(), senderId)
                && messageId != null && messageId.matches("[0-9]{1,32}")
                && messageAt != null && !messageAt.isAfter(Instant.now().plusSeconds(60));
    }
}
