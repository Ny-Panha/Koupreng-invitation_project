package com.koupreng.backend.memory.api.dto;

import com.koupreng.backend.memory.domain.MemoryModerationStatus;
import jakarta.validation.constraints.NotNull;

public record MemoryModerationRequest(@NotNull MemoryModerationStatus status) {}

