package com.koupreng.backend.invitation.api.dto;

import jakarta.validation.constraints.NotBlank;

public record InvitationVisibilityRequest(@NotBlank(message = "Visibility is required") String visibility) {
}
