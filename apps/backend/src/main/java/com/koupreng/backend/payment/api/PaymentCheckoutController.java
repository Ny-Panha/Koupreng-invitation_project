package com.koupreng.backend.payment.api;

import com.koupreng.backend.payment.api.dto.CheckoutRequest;
import com.koupreng.backend.payment.api.dto.CheckoutResponse;
import com.koupreng.backend.payment.api.dto.PaymentProviderCapability;
import com.koupreng.backend.payment.api.dto.PaymentReceiptResponse;
import com.koupreng.backend.payment.api.dto.PaymentRecoveryRequest;
import com.koupreng.backend.payment.application.HostedPaymentRecovery;
import com.koupreng.backend.payment.application.PaymentCheckoutService;
import com.koupreng.backend.shared.response.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Koupreng Pay")
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class PaymentCheckoutController {
    private final PaymentCheckoutService checkout;
    private final HostedPaymentRecovery recovery;

    @PostMapping("/payments/checkout")
    public ApiResponse<CheckoutResponse> create(Authentication authentication,
            @RequestHeader("Idempotency-Key") String key, @Valid @RequestBody CheckoutRequest request) {
        return ApiResponse.success("Checkout ready", checkout.create(authentication, key, request));
    }

    @GetMapping({"/payments/{orderCode}", "/payments/{orderCode}/status"})
    public ApiResponse<CheckoutResponse> get(Authentication authentication, @PathVariable String orderCode) {
        return ApiResponse.success("Payment order", checkout.get(authentication, orderCode));
    }

    @PostMapping("/payments/{orderCode}/refresh")
    public ApiResponse<CheckoutResponse> refresh(Authentication authentication, @PathVariable String orderCode) {
        return get(authentication, orderCode);
    }

    @GetMapping("/payments/{orderCode}/recovery")
    public ApiResponse<HostedPaymentRecovery.State> recoveryStatus(Authentication authentication,
            @PathVariable String orderCode) {
        return ApiResponse.success("Payment lookup status", recovery.get(authentication, orderCode));
    }

    @PostMapping("/payments/{orderCode}/recovery")
    public ApiResponse<HostedPaymentRecovery.State> submitRecovery(Authentication authentication,
            @PathVariable String orderCode, @Valid @RequestBody PaymentRecoveryRequest request) {
        return ApiResponse.success("Payment lookup saved", recovery.submit(authentication, orderCode, request));
    }

    @PostMapping("/payments/{orderCode}/cancel")
    public ApiResponse<CheckoutResponse> cancel(Authentication authentication, @PathVariable String orderCode) {
        return ApiResponse.success("Local checkout cancelled", checkout.cancel(authentication, orderCode));
    }

    @GetMapping("/payments/{orderCode}/receipt")
    public ApiResponse<PaymentReceiptResponse> receipt(Authentication authentication, @PathVariable String orderCode) {
        return ApiResponse.success("Payment receipt", checkout.receipt(authentication, orderCode));
    }

    @GetMapping("/payments/capabilities")
    public ApiResponse<List<PaymentProviderCapability>> capabilities() {
        return ApiResponse.success("Checkout capabilities", checkout.capabilities());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping({"/admin/payments/providers", "/admin/payments/providers/health"})
    public ApiResponse<List<PaymentProviderCapability>> providerHealth() {
        return ApiResponse.success("Payment provider configuration", checkout.capabilities());
    }
}
