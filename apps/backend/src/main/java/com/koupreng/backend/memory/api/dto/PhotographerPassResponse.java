package com.koupreng.backend.memory.api.dto;

import java.time.Instant;

public record PhotographerPassResponse(
        Long id,
        String label,
        String tokenPrefix,
        String rawToken,
        String portalUrl,
        boolean active,
        Instant lastUsedAt,
        Instant revokedAt,
        Instant createdAt
) {}

