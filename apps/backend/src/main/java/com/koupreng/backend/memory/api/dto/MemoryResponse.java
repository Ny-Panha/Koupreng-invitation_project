package com.koupreng.backend.memory.api.dto;

import java.time.Instant;

public record MemoryResponse(
        Long id,
        String uploaderRole,
        String uploaderName,
        String albumName,
        String caption,
        String mimeType,
        Long fileSize,
        Integer width,
        Integer height,
        String moderationStatus,
        String imageUrl,
        Integer displayOrder,
        Instant createdAt
) {}

