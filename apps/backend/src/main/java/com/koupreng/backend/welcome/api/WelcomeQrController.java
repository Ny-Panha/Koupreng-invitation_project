package com.koupreng.backend.welcome.api;

import com.koupreng.backend.shared.response.ApiResponse;
import com.koupreng.backend.welcome.api.dto.WelcomeQrResponse;
import com.koupreng.backend.welcome.api.dto.WelcomeQrSettingsRequest;
import com.koupreng.backend.welcome.application.WelcomeHubService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Event Welcome QR", description = "Owner management for venue entrance Welcome QR and guest hub settings.")
@SecurityRequirement(name = "bearerAuth")
public class WelcomeQrController {

    private final WelcomeHubService welcomeHubService;

    public WelcomeQrController(WelcomeHubService welcomeHubService) {
        this.welcomeHubService = welcomeHubService;
    }

    @GetMapping("/invitations/{invitationId}/welcome-qr")
    public ResponseEntity<ApiResponse<WelcomeQrResponse>> getWelcomeQr(
            Authentication authentication,
            @PathVariable Long invitationId
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Event Welcome QR loaded",
                welcomeHubService.getOrCreateWelcomeQr(authentication, invitationId)
        ));
    }

    @PostMapping("/invitations/{invitationId}/welcome-qr/regenerate")
    public ResponseEntity<ApiResponse<WelcomeQrResponse>> regenerateWelcomeQr(
            Authentication authentication,
            @PathVariable Long invitationId
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Event Welcome QR regenerated",
                welcomeHubService.regenerateWelcomeQr(authentication, invitationId)
        ));
    }

    @PatchMapping("/invitations/{invitationId}/welcome-qr/settings")
    public ResponseEntity<ApiResponse<WelcomeQrResponse>> updateSettings(
            Authentication authentication,
            @PathVariable Long invitationId,
            @Valid @RequestBody WelcomeQrSettingsRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Event Welcome QR settings updated",
                welcomeHubService.updateSettings(authentication, invitationId, request)
        ));
    }
}
