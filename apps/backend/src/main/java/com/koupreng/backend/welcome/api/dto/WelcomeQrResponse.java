package com.koupreng.backend.welcome.api.dto;

import java.time.Instant;

public record WelcomeQrResponse(
        Long invitationId,
        String slug,
        String welcomeUrl,
        String qrCodeDataUri,
        String tokenType,
        String status,
        String seatLookupMode,
        boolean memoriesEnabled,
        boolean guestUploadsEnabled,
        boolean autoApprovePhotographer,
        Instant updatedAt,
        Instant rotatedAt,
        Instant revokedAt
) {}
