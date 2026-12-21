package com.koupreng.backend.notification.api;

import com.koupreng.backend.notification.application.WebPushService;
import com.koupreng.backend.shared.response.ApiResponse;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.HandlerMapping;

import java.util.Map;
import java.util.UUID;

@RestController
@PreAuthorize("isAuthenticated()")
@RequestMapping({"/api/v1/notifications/push", "/api/v1/admin/notifications/push"})
@SecurityRequirement(name = "bearerAuth")
public class WebPushController {
    public record WebPushPreferences(@Min(0) @Max(31) int categories,
                                     @NotBlank @Pattern(regexp = "en|km") String language) { }
    public record WebPushEnrollment(@NotBlank @Size(max = 2100) String endpoint,
                                    @NotBlank @Pattern(regexp = "[A-Za-z0-9_-]{87}") String p256dh,
                                    @NotBlank @Pattern(regexp = "[A-Za-z0-9_-]{22}") String auth,
                                    @Valid @NotNull WebPushPreferences preferences) { }

    private final WebPushService service;

    public WebPushController(WebPushService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<WebPushService.State>> state(Authentication authentication,
            HttpServletRequest request, @RequestParam(required = false) UUID device) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(ApiResponse.success("Push settings", service.state(authentication, audience(request), device)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Void> enroll(Authentication authentication, HttpServletRequest request,
            @PathVariable UUID id,
            @io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(
                    schema = @Schema(implementation = WebPushEnrollment.class),
                    examples = @ExampleObject(name = "browserSubscription", value = """
                            {"endpoint":"https://fcm.googleapis.com/wp/example-subscription",
                             "p256dh":"replace-with-browser-key","auth":"replace-with-browser-auth",
                             "preferences":{"categories":1,"language":"en"}}
                            """)))
            @Valid @RequestBody WebPushEnrollment body) {
        service.enroll(authentication, audience(request), id, body.endpoint(), body.p256dh(), body.auth(),
                body.preferences().categories(), body.preferences().language());
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    @PatchMapping("/{id}")
    public ResponseEntity<Void> preferences(Authentication authentication, HttpServletRequest request,
            @PathVariable UUID id,
            @io.swagger.v3.oas.annotations.parameters.RequestBody(content = @Content(
                    schema = @Schema(implementation = WebPushPreferences.class),
                    examples = @ExampleObject(name = "devicePreferences", value = """
                            {"categories":1,"language":"km"}
                            """)))
            @Valid @RequestBody WebPushPreferences body) {
        service.preferences(authentication, audience(request), id, body.categories(), body.language());
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> revoke(Authentication authentication, HttpServletRequest request,
            @PathVariable UUID id) {
        service.revoke(authentication, audience(request), id);
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    @PostMapping("/{id}/test")
    public ResponseEntity<ApiResponse<Map<String, String>>> test(Authentication authentication,
            HttpServletRequest request, @PathVariable UUID id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(ApiResponse.success(
                "Push service result", Map.of("outcome", service.test(authentication, audience(request), id))));
    }

    private String audience(HttpServletRequest request) {
        String path = String.valueOf(request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE));
        return path.startsWith("/api/v1/admin/") ? "admin" : "user";
    }
}
