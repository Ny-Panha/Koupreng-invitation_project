package com.koupreng.backend.admin.api;

import com.koupreng.backend.admin.api.dto.AdminActivationResetRequest;
import com.koupreng.backend.admin.api.dto.AdminAccountPage;
import com.koupreng.backend.admin.api.dto.AdminCreateCustomerRequest;
import com.koupreng.backend.admin.api.dto.AdminCustomerProvisioningResponse;
import com.koupreng.backend.admin.api.dto.AdminGrantCatalogItemResponse;
import com.koupreng.backend.admin.api.dto.AdminGrantSubscriptionRequest;
import com.koupreng.backend.admin.api.dto.AdminSubscriptionSummaryResponse;
import com.koupreng.backend.admin.application.AdminCustomerProvisioningService;
import com.koupreng.backend.admin.application.AdminReconciliationService;
import com.koupreng.backend.admin.application.AdminSubscriptionGrantService;
import com.koupreng.backend.shared.response.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Validated
@RequiredArgsConstructor
@RequestMapping("/api/v1/admin/customers")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Customer access administration")
@SecurityRequirement(name = "bearerAuth")
public class AdminCustomersController {

    private final AdminCustomerProvisioningService customers;
    private final AdminSubscriptionGrantService grants;
    private final AdminReconciliationService reconciliation;

    @GetMapping
    public ApiResponse<AdminAccountPage> directory(
            @RequestParam(required = false) @Pattern(regexp = "USER|STAFF|ADMIN") String role,
            @RequestParam(required = false) @Pattern(regexp = "ACTIVE|DISABLED") String status,
            @RequestParam(required = false) @Size(max = 160) String search,
            @RequestParam(defaultValue = "0") @Min(0) @Max(100000) int page,
            @RequestParam(defaultValue = "50") @Min(1) @Max(100) int size) {
        return ApiResponse.success("Account directory loaded", customers.directory(role, status, search, page, size));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<AdminCustomerProvisioningResponse>> create(
            @Valid @RequestBody AdminCreateCustomerRequest input,
            @RequestHeader(name = "Idempotency-Key", required = false) @Size(max = 80) String key,
            Authentication actor,
            HttpServletRequest request) {
        var receipt = customers.provisionCustomer(actor, input, key, request);
        return ResponseEntity.status(receipt.replayed() ? HttpStatus.OK : HttpStatus.CREATED)
                .cacheControl(CacheControl.noStore()).body(ApiResponse.success("Customer provisioned", receipt));
    }

    @PostMapping("/{userId}/activation-reset")
    public ResponseEntity<ApiResponse<AdminCustomerProvisioningResponse>> resetActivation(
            @PathVariable Long userId,
            @Valid @RequestBody AdminActivationResetRequest input,
            Authentication actor,
            HttpServletRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(ApiResponse.success("Temporary credential issued",
                        customers.resetActivationCredential(actor, userId, input, request)));
    }

    @GetMapping("/grant-catalog")
    public ApiResponse<List<AdminGrantCatalogItemResponse>> grantCatalog() {
        return ApiResponse.success("Grant catalog loaded", grants.catalog());
    }

    @PostMapping("/{userId}/subscription-grants")
    public ApiResponse<AdminSubscriptionSummaryResponse> changeGrant(
            @PathVariable Long userId,
            @Valid @RequestBody AdminGrantSubscriptionRequest input,
            @RequestHeader(name = "Idempotency-Key", required = false) @Size(max = 80) String key,
            Authentication actor,
            HttpServletRequest request) {
        return ApiResponse.success("Subscription access updated",
                grants.manageCustomerGrant(actor, userId, input, key, request));
    }

    @GetMapping("/{userId}/subscriptions")
    public ApiResponse<List<AdminSubscriptionSummaryResponse>> subscriptions(@PathVariable Long userId) {
        return ApiResponse.success("Customer subscriptions loaded", reconciliation.customerSubscriptions(userId));
    }
}
