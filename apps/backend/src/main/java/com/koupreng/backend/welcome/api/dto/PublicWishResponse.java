package com.koupreng.backend.welcome.api.dto;

import java.time.Instant;

public record PublicWishResponse(
        String guestName,
        String message,
        Instant respondedAt
) {}
