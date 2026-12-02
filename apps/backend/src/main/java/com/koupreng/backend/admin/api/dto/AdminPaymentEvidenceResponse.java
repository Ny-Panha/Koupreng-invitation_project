package com.koupreng.backend.admin.api.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Pure DTO representing reconciliation context, claimant details, and ABA PayWay/Telegram evidence for an order.
 */
public record AdminPaymentEvidenceResponse(
        String orderCode,
        String itemType,
        String status,
        BigDecimal amount,
        BigDecimal paidAmount,
        String currency,
        String provider,
        String itemName,
        Long customerId,
        String customerName,
        String customerEmail,
        String claimantPayerName,
        String claimantLast3,
        String paymentNote,
        String paymentLink,
        String paywayTransactionId,
        String paywayApprovalCode,
        String confirmSource,
        String confirmedBy,
        Instant confirmedAt,
        Instant paidAt,
        Instant expiresAt,
        Instant createdAt,
        String telegramMessageId,
        String telegramSenderUsername,
        String rawTelegramMessage,
        EvidenceRecord matchedEvidence,
        List<CandidateAlert> candidateSignals,
        long competingPendingCount
) {

    public record EvidenceRecord(
            String transactionId,
            BigDecimal amount,
            String currency,
            String payerName,
            String payerLast3,
            String approvalCode,
            String remark,
            boolean trusted,
            String verificationMethod,
            String verifiedBy,
            Instant verifiedAt,
            String verifiedMerchant,
            String verificationNotes,
            String outcome,
            Instant merchantMessageAt,
            Instant receivedAt
    ) {
    }

    public record CandidateAlert(
            String transactionId,
            String payerName,
            String payerLast3,
            String approvalCode,
            String outcome,
            boolean trusted,
            String linkedOrderCode,
            Instant merchantMessageAt,
            Instant receivedAt
    ) {
    }
}
