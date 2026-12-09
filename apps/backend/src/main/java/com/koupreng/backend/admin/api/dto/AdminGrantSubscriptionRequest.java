package com.koupreng.backend.admin.api.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public record AdminGrantSubscriptionRequest(
        @Schema(description = "GRANT_IMMEDIATE, UPGRADE, DOWNGRADE, EXTEND, SCHEDULE_AFTER_CURRENT, or REVOKE")
        @NotBlank(message = "Action is required")
        String action,

        Long packageId,

        Instant startDate,

        @Min(1) @Max(3650)
        Integer durationDays,

        @NotBlank(message = "Grant or change reason is required")
        @Size(min = 3, max = 240)
        String reason,

        @Size(max = 80)
        String idempotencyKey
) {
}
