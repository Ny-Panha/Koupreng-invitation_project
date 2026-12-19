package com.koupreng.backend.welcome.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record PublicSeatLookupRequest(
        @NotBlank @Size(max = 120) String welcomeToken,
        @Size(max = 255) String query,
        @Positive Long candidateId,
        @Size(max = 160) String candidateRef,
        @Size(max = 120) String verificationCode
) {}
