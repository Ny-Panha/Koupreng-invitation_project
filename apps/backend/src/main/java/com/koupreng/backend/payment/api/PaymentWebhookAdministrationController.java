package com.koupreng.backend.payment.api;

import com.koupreng.backend.payment.application.webhook.PaymentWebhookAdministration;
import com.koupreng.backend.payment.application.webhook.PaymentWebhookAdministration.Attempt;
import com.koupreng.backend.payment.application.webhook.PaymentWebhookAdministration.History;
import com.koupreng.backend.payment.application.webhook.PaymentWebhookAdministration.Queued;
import com.koupreng.backend.shared.response.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.Positive;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Validated
@RestController
@RequestMapping("/api/v1/admin/payments/webhooks")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Payments", description = "Administrative payment verification and fulfillment.")
@SecurityRequirement(name = "bearerAuth")
public class PaymentWebhookAdministrationController {
    private final PaymentWebhookAdministration administration;

    public PaymentWebhookAdministrationController(PaymentWebhookAdministration administration) {
        this.administration = administration;
    }

    @GetMapping("/deliveries")
    public ApiResponse<History> history(@RequestParam(required = false) @Positive Long beforeId) {
        return ApiResponse.success("Payment webhook delivery history",
                administration.history(beforeId == null ? Long.MAX_VALUE : beforeId));
    }

    @GetMapping("/deliveries/{id}/attempts")
    public ApiResponse<List<Attempt>> attempts(@PathVariable @Positive long id,
                                               @RequestParam(required = false) @Positive Integer beforeAttempt) {
        return ApiResponse.success("Payment webhook delivery attempts",
                administration.attempts(id, beforeAttempt == null ? Integer.MAX_VALUE : beforeAttempt));
    }

    @PostMapping("/deliveries/{id}/retry")
    public ResponseEntity<ApiResponse<Queued>> retry(@PathVariable @Positive long id,
                                                     Authentication actor, HttpServletRequest request) {
        return ResponseEntity.accepted().body(ApiResponse.success("Payment webhook retry queued",
                administration.retry(id, actor, request)));
    }

    @PostMapping("/test")
    public ResponseEntity<ApiResponse<Queued>> test(Authentication actor, HttpServletRequest request) {
        return ResponseEntity.accepted().body(ApiResponse.success("Test webhook queued", administration.test(actor, request)));
    }
}
