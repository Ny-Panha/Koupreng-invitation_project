package com.koupreng.backend.admin.api.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AdminCreateCustomerRequest(
        @NotBlank(message = "Full name is required")
        @Size(max = 120)
        String fullName,

        @Email(message = "Invalid email format")
        @Size(max = 255)
        String email,

        @Size(max = 30)
        String phone,

        @Schema(description = "GENERATED (default) or MANUAL")
        String passwordMode,

        @Schema(format = "password", accessMode = Schema.AccessMode.WRITE_ONLY)
        @Size(min = 8, max = 100)
        String temporaryPassword,

        @Min(1) @Max(72)
        Integer tempPasswordValidHours,

        Long packageId,

        @Min(1) @Max(3650)
        Integer durationDays,

        @Size(max = 240)
        String grantReason,

        @Size(max = 80)
        String idempotencyKey
) {
}
