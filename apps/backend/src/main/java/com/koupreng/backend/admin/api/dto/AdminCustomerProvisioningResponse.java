package com.koupreng.backend.admin.api.dto;

import java.time.Instant;
import java.util.List;

/**
 * Safe one-time receipt returned when provisioning or resetting a customer credential.
 * Never persisted with plaintext secret; idempotent replays omit temporaryPassword.
 */
public record AdminCustomerProvisioningResponse(
        AdminUserResponse customer,
        AdminSubscriptionSummaryResponse subscription,
        List<String> loginIdentifiers,
        String activationState,
        String deliveryChannel,
        Instant tempPasswordExpiresAt,
        String temporaryPassword,
        boolean secretReturnedOnce,
        boolean replayed
) {
}
