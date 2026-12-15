package com.koupreng.backend.welcome.api;

import com.koupreng.backend.shared.response.ApiResponse;
import com.koupreng.backend.shared.security.ClientAddressResolver;
import com.koupreng.backend.welcome.api.dto.*;
import com.koupreng.backend.welcome.application.WelcomeHubService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/public/welcome")
@Tag(name = "Public Welcome Hub", description = "Venue entrance QR guest portal: welcome hub, secure seat lookup, program, menu, and wishes.")
public class PublicWelcomeController {

    private final WelcomeHubService welcomeHubService;
    private final ClientAddressResolver clientAddressResolver;

    public PublicWelcomeController(WelcomeHubService welcomeHubService, ClientAddressResolver clientAddressResolver) {
        this.welcomeHubService = welcomeHubService;
        this.clientAddressResolver = clientAddressResolver;
    }

    @Operation(summary = "Load public Event Welcome Hub")
    @GetMapping("/{slug}")
    public ResponseEntity<ApiResponse<PublicWelcomeHubResponse>> hub(
            @PathVariable String slug,
            @RequestParam(name = "w") String welcomeToken,
            HttpServletRequest servletRequest
    ) {
        String ip = clientAddressResolver.resolve(servletRequest);
        return ResponseEntity.ok()
                .header("Cache-Control", "no-store, private")
                .header("Referrer-Policy", "no-referrer")
                .header("X-Robots-Tag", "noindex, nofollow")
                .body(ApiResponse.success("Welcome hub loaded", welcomeHubService.publicHub(slug, welcomeToken, ip)));
    }

    @Operation(summary = "Lookup guest table assignment on Welcome Hub")
    @PostMapping("/{slug}/seat-lookup")
    public ResponseEntity<ApiResponse<PublicSeatLookupResponse>> lookupSeat(
            @PathVariable String slug,
            @Valid @RequestBody PublicSeatLookupRequest request,
            HttpServletRequest servletRequest
    ) {
        String ip = clientAddressResolver.resolve(servletRequest);
        return ResponseEntity.ok()
                .header("Cache-Control", "no-store, private")
                .header("Referrer-Policy", "no-referrer")
                .header("X-Robots-Tag", "noindex, nofollow")
                .body(ApiResponse.success("Seat lookup complete", welcomeHubService.lookupSeat(slug, request, ip)));
    }

    @Operation(summary = "Load guest-specific welcome portal page using opaque HMAC guest token")
    @GetMapping("/{slug}/guest/{guestToken}")
    public ResponseEntity<ApiResponse<PublicGuestPortalResponse>> guestPortal(
            @PathVariable String slug,
            @PathVariable String guestToken,
            @RequestParam(name = "w") String welcomeToken,
            HttpServletRequest servletRequest
    ) {
        String ip = clientAddressResolver.resolve(servletRequest);
        return ResponseEntity.ok()
                .header("Cache-Control", "no-store, private")
                .header("Referrer-Policy", "no-referrer")
                .header("X-Robots-Tag", "noindex, nofollow")
                .body(ApiResponse.success("Guest portal loaded",
                        welcomeHubService.publicGuestPortal(slug, guestToken, welcomeToken, ip)));
    }

    @Operation(summary = "List approved wedding wishes for Welcome Hub")
    @GetMapping("/{slug}/wishes")
    public ResponseEntity<ApiResponse<List<PublicWishResponse>>> listWishes(
            @PathVariable String slug,
            @RequestParam(name = "w") String welcomeToken,
            HttpServletRequest servletRequest
    ) {
        String ip = clientAddressResolver.resolve(servletRequest);
        return ResponseEntity.ok()
                .header("Cache-Control", "no-store, private")
                .header("Referrer-Policy", "no-referrer")
                .header("X-Robots-Tag", "noindex, nofollow")
                .body(ApiResponse.success("Wishes loaded", welcomeHubService.publicWishes(slug, welcomeToken, ip)));
    }

    @Operation(summary = "Submit a guest wish from Welcome Hub for host approval")
    @PostMapping("/{slug}/wishes")
    public ResponseEntity<ApiResponse<PublicWishResponse>> submitWish(
            @PathVariable String slug,
            @Valid @RequestBody PublicWelcomeWishRequest request,
            HttpServletRequest servletRequest
    ) {
        String ip = clientAddressResolver.resolve(servletRequest);
        return ResponseEntity.status(HttpStatus.CREATED)
                .header("Cache-Control", "no-store, private")
                .header("Referrer-Policy", "no-referrer")
                .header("X-Robots-Tag", "noindex, nofollow")
                .body(ApiResponse.success("Wish submitted for approval", welcomeHubService.submitPublicWish(slug, request, ip)));
    }
}
