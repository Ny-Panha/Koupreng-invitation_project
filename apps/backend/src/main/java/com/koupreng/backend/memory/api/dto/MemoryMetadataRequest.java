package com.koupreng.backend.memory.api.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public record MemoryMetadataRequest(
        @Size(max = 120) String albumName,
        @Size(max = 500) String caption,
        @Min(0) @Max(1_000_000) Integer displayOrder
) {}
