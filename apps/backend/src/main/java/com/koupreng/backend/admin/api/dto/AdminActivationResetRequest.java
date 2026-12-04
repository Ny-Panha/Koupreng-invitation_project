package com.koupreng.backend.admin.api.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public record AdminActivationResetRequest(
        @Schema(description = "GENERATED (default) or MANUAL")
        String passwordMode,

        @Schema(format = "password", accessMode = Schema.AccessMode.WRITE_ONLY)
        @Size(min = 8, max = 100)
        String temporaryPassword,

        @Min(1) @Max(72)
        Integer tempPasswordValidHours,

        @Size(max = 240)
        String reason
) {
}
