package com.koupreng.backend.admin.api.dto;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Pure DTO for admin inspection of customer subscription lifecycle and frozen entitlements.
 */
public record AdminSubscriptionSummaryResponse(
        Long id,
        Long userId,
        String userName,
        String userEmail,
        Long packageId,
        String packageCode,
        String packageName,
        String orderCode,
        BigDecimal amount,
        String currency,
        String status,
        String paymentStatus,
        String source,
        boolean active,
        Instant startDate,
        Instant endDate,
        String confirmSource,
        String confirmedBy,
        Instant createdAt,
        String grantSource,
        String grantReason,
        Long grantedByAdminId,
        Instant revokedAt,
        String revokeReason
) {
    public AdminSubscriptionSummaryResponse(
            Long id,
            Long userId,
            String userName,
            String userEmail,
            Long packageId,
            String packageCode,
            String packageName,
            String orderCode,
            BigDecimal amount,
            String currency,
            String status,
            String paymentStatus,
            String source,
            boolean active,
            Instant startDate,
            Instant endDate,
            String confirmSource,
            String confirmedBy,
            Instant createdAt
    ) {
        this(id, userId, userName, userEmail, packageId, packageCode, packageName, orderCode, amount, currency,
                status, paymentStatus, source, active, startDate, endDate, confirmSource, confirmedBy, createdAt,
                "DEMO_ADMIN_GRANT".equals(confirmSource) || "ADMIN_GRANT".equals(confirmSource) ? "ADMIN_GRANT" : "PAID_ORDER",
                null, null, null, null);
    }
}
