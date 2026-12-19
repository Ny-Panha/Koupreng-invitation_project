package com.koupreng.backend.payment.api;

import com.koupreng.backend.shared.response.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.context.annotation.Profile;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Deterministic, read-only checkout simulations with no order, evidence or entitlement persistence. */
@RestController
@Profile("payment-sandbox & !prod & !production & !staging")
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/api/v1/admin/payments/sandbox")
@SecurityRequirement(name = "bearerAuth")
public class PaymentSandboxController {
    @GetMapping("/{scenario}")
    public ApiResponse<Simulation> get(@PathVariable Scenario scenario) {
        return ApiResponse.success("Simulated payment", new Simulation("MOCK", false, scenario, scenario.status));
    }

    public record Simulation(String provider, boolean livemode, Scenario scenario, String status) { }

    public enum Scenario {
        PENDING("PENDING"), SUCCESS("PAID"), EXPIRED("EXPIRED"),
        AMOUNT_MISMATCH("REVIEW_REQUIRED"), CURRENCY_MISMATCH("REVIEW_REQUIRED"),
        MERCHANT_MISMATCH("REVIEW_REQUIRED"), DUPLICATE_TRANSACTION("REVIEW_REQUIRED"),
        CONFLICTING_REFERENCE("REVIEW_REQUIRED"), MISSING_ORDER_REFERENCE("REVIEW_REQUIRED"),
        CONCURRENT_IDENTICAL_AMOUNTS("REVIEW_REQUIRED"), LATE_PAYMENT("REVIEW_REQUIRED"),
        LOST_PROVIDER_RESPONSE("VERIFYING"), NETWORK_TIMEOUT("VERIFYING"),
        DUPLICATE_WEBHOOK("PAID"), INVALID_WEBHOOK_SIGNATURE("PENDING"),
        PROVIDER_DOWNTIME("UNAVAILABLE"), NOTIFICATION_FAILURE("PAID");

        private final String status;

        Scenario(String status) {
            this.status = status;
        }
    }
}
