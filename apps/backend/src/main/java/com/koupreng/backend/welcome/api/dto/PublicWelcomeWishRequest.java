package com.koupreng.backend.welcome.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PublicWelcomeWishRequest(
        @NotBlank @Size(max = 120) String welcomeToken,
        @NotBlank @Size(max = 120) String guestName,
        @NotBlank @Size(max = 600) String message
) {}
