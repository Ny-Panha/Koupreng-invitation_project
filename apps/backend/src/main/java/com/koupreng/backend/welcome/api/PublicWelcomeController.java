package com.koupreng.backend.welcome.api;

import com.koupreng.backend.shared.response.ApiResponse;
import com.koupreng.backend.shared.security.ClientAddressResolver;
import com.koupreng.backend.welcome.api.dto.PublicSeatLookupRequest;
import com.koupreng.backend.welcome.api.dto.PublicSeatLookupResponse;
import com.koupreng.backend.welcome.api.dto.PublicWelcomeHubResponse;
import com.koupreng.backend.welcome.application.WelcomeHubService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/public/welcome")
@Tag(name = "Public Welcome Hub", description = "Venue entrance QR guest portal: welcome hub, secure seat lookup, program, and menu.")
public class PublicWelcomeController {

    private final WelcomeHubService welcomeHubService;
    private final ClientAddressResolver clientAddressResolver;

    public PublicWelcomeController(WelcomeHubService welcomeHubService, ClientAddressResolver clientAddressResolver) {
        this.welcomeHubService = welcomeHubService;
        this.clientAddressResolver = clientAddressResolver;
    }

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
}
