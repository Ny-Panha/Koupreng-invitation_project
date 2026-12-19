package com.koupreng.backend.admin.api;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.koupreng.backend.shared.response.ApiResponse;
import com.koupreng.backend.admin.api.dto.AdminCreateUserRequest;
import com.koupreng.backend.admin.api.dto.AdminInvitationModerationRequest;
import com.koupreng.backend.admin.api.dto.AdminInvitationStatusRequest;
import com.koupreng.backend.admin.api.dto.AdminPaymentEvidenceResponse;
import com.koupreng.backend.admin.api.dto.AdminReportResponse;
import com.koupreng.backend.admin.api.dto.AdminSubscriptionSummaryResponse;
import com.koupreng.backend.admin.api.dto.AdminTemplateFeaturedRequest;
import com.koupreng.backend.admin.api.dto.AdminTemplatePremiumRequest;
import com.koupreng.backend.admin.api.dto.AdminTemplateRequest;
import com.koupreng.backend.admin.api.dto.AdminTemplateResponse;
import com.koupreng.backend.admin.api.dto.AdminUpdateUserRoleRequest;
import com.koupreng.backend.admin.api.dto.AdminUserResponse;
import com.koupreng.backend.audit.api.dto.SystemAuditLogResponse;
import com.koupreng.backend.invitation.api.dto.InvitationResponse;
import com.koupreng.backend.subscription.api.dto.SubscriptionPackageResponse;
import com.koupreng.backend.subscription.api.dto.SubscriptionPackageRequest;
import com.koupreng.backend.payment.api.dto.PaymentHistoryResponse;
import com.koupreng.backend.payment.api.dto.PaymentConfirmResponse;
import com.koupreng.backend.subscription.application.SubscriptionService;
import com.koupreng.backend.payment.application.PaymentHistoryService;
import com.koupreng.backend.admin.application.AdminManagementService;
import com.koupreng.backend.admin.application.AdminReconciliationService;
import com.koupreng.backend.audit.application.AuditLogService;
import com.koupreng.backend.shared.exception.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.validation.annotation.Validated;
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

import java.util.List;

@RestController
@Validated
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/api/v1/admin")
@Tag(name = "Administration", description = "ADMIN-only user, template, invitation, reporting, package, payment, and audit operations.")
@SecurityRequirement(name = "bearerAuth")
public class AdminManagementController {

    private final AdminManagementService adminManagementService;
    private final AdminReconciliationService reconciliationService;
    private final AuditLogService auditLogService;
    private final SubscriptionService subscriptionService;
    private final PaymentHistoryService paymentHistoryService;
    private final com.koupreng.backend.admin.application.AdminReportingService reportingService;
    private final com.koupreng.backend.admin.application.AdminReportExportService reportExports;

    public AdminManagementController(
            AdminManagementService adminManagementService,
            AdminReconciliationService reconciliationService,
            AuditLogService auditLogService,
            SubscriptionService subscriptionService,
            PaymentHistoryService paymentHistoryService,
            com.koupreng.backend.admin.application.AdminReportingService reportingService,
            com.koupreng.backend.admin.application.AdminReportExportService reportExports
    ) {
        this.adminManagementService = adminManagementService;
        this.reconciliationService = reconciliationService;
        this.auditLogService = auditLogService;
        this.subscriptionService = subscriptionService;
        this.paymentHistoryService = paymentHistoryService;
        this.reportingService = reportingService;
        this.reportExports = reportExports;
    }

    @PostMapping("/users")
    public ResponseEntity<ApiResponse<AdminUserResponse>> createUser(
            Authentication authentication,
            @Valid @RequestBody AdminCreateUserRequest requestBody,
            HttpServletRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "User created successfully",
                adminManagementService.createUser(authentication, requestBody, request)
        ));
    }

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<AdminUserResponse>>> listUsers() {
        return ResponseEntity.ok(ApiResponse.success("Users fetched successfully", adminManagementService.listUsers()));
    }

    @GetMapping("/users/{userId}")
    public ResponseEntity<ApiResponse<AdminUserResponse>> getUser(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.success("User fetched successfully", adminManagementService.getUser(userId)));
    }

    @PatchMapping("/users/{userId}/activate")
    public ResponseEntity<ApiResponse<AdminUserResponse>> activateUser(
            Authentication authentication,
            @PathVariable Long userId,
            HttpServletRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "User activated successfully",
                adminManagementService.activateUser(authentication, userId, request)
        ));
    }

    @PatchMapping("/users/{userId}/deactivate")
    public ResponseEntity<ApiResponse<AdminUserResponse>> deactivateUser(
            Authentication authentication,
            @PathVariable Long userId,
            HttpServletRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "User deactivated successfully",
                adminManagementService.deactivateUser(authentication, userId, request)
        ));
    }

    @PatchMapping("/users/{userId}/role")
    public ResponseEntity<ApiResponse<AdminUserResponse>> updateUserRole(
            Authentication authentication,
            @PathVariable Long userId,
            @Valid @RequestBody AdminUpdateUserRoleRequest requestBody,
            HttpServletRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "User role updated successfully",
                adminManagementService.updateUserRole(authentication, userId, requestBody.getRole(), request)
        ));
    }

    @GetMapping("/users/{userId}/invitations")
    public ResponseEntity<ApiResponse<List<InvitationResponse>>> listUserInvitations(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.success(
                "User invitations fetched successfully",
                adminManagementService.listUserInvitations(userId)
        ));
    }

    @GetMapping("/templates")
    public ResponseEntity<ApiResponse<List<AdminTemplateResponse>>> listTemplates() {
        return ResponseEntity.ok(ApiResponse.success("Templates fetched successfully", adminManagementService.listTemplates()));
    }

    @PostMapping("/templates")
    public ResponseEntity<ApiResponse<AdminTemplateResponse>> createTemplate(
            Authentication authentication,
            @Valid @RequestBody AdminTemplateRequest requestBody,
            HttpServletRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Template created successfully",
                adminManagementService.createTemplate(authentication, requestBody, request)
        ));
    }

    @GetMapping("/templates/{templateId}")
    public ResponseEntity<ApiResponse<AdminTemplateResponse>> getTemplate(@PathVariable Long templateId) {
        return ResponseEntity.ok(ApiResponse.success("Template fetched successfully", adminManagementService.getTemplate(templateId)));
    }

    @PutMapping("/templates/{templateId}")
    public ResponseEntity<ApiResponse<AdminTemplateResponse>> updateTemplate(
            Authentication authentication,
            @PathVariable Long templateId,
            @Valid @RequestBody AdminTemplateRequest requestBody,
            HttpServletRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Template updated successfully",
                adminManagementService.updateTemplate(authentication, templateId, requestBody, request)
        ));
    }

    @PatchMapping("/templates/{templateId}/activate")
    public ResponseEntity<ApiResponse<AdminTemplateResponse>> activateTemplate(
            Authentication authentication,
            @PathVariable Long templateId,
            HttpServletRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Template activated successfully",
                adminManagementService.activateTemplate(authentication, templateId, request)
        ));
    }

    @PatchMapping("/templates/{templateId}/deactivate")
    public ResponseEntity<ApiResponse<AdminTemplateResponse>> deactivateTemplate(
            Authentication authentication,
            @PathVariable Long templateId,
            HttpServletRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Template deactivated successfully",
                adminManagementService.deactivateTemplate(authentication, templateId, request)
        ));
    }

    @PatchMapping("/templates/{templateId}/premium")
    public ResponseEntity<ApiResponse<AdminTemplateResponse>> updateTemplatePremium(
            Authentication authentication,
            @PathVariable Long templateId,
            @RequestBody(required = false) AdminTemplatePremiumRequest requestBody,
            HttpServletRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Template premium flag updated successfully",
                adminManagementService.updateTemplatePremium(authentication, templateId, requestBody, request)
        ));
    }

    @PatchMapping("/templates/{templateId}/featured")
    public ResponseEntity<ApiResponse<AdminTemplateResponse>> updateTemplateFeatured(
            Authentication authentication,
            @PathVariable Long templateId,
            @RequestBody(required = false) AdminTemplateFeaturedRequest requestBody,
            HttpServletRequest request
    ) {
        boolean featured = requestBody != null && Boolean.TRUE.equals(requestBody.getFeatured());
        return ResponseEntity.ok(ApiResponse.success(
                "Template featured flag updated successfully",
                adminManagementService.updateTemplateFeatured(authentication, templateId, featured, request)
        ));
    }

    @DeleteMapping("/templates/{templateId}")
    public ResponseEntity<ApiResponse<Void>> deleteTemplate(
            Authentication authentication,
            @PathVariable Long templateId,
            HttpServletRequest request
    ) {
        adminManagementService.deleteTemplate(authentication, templateId, request);
        return ResponseEntity.ok(ApiResponse.success("Template deleted or deactivated successfully", null));
    }

    @GetMapping("/invitations")
    public ResponseEntity<ApiResponse<List<InvitationResponse>>> listInvitations() {
        return ResponseEntity.ok(ApiResponse.success(
                "Invitations fetched successfully",
                adminManagementService.listInvitations()
        ));
    }

    @PatchMapping("/invitations/{invitationId}/moderate")
    public ResponseEntity<ApiResponse<InvitationResponse>> moderateInvitation(
            Authentication authentication,
            @PathVariable Long invitationId,
            @Valid @RequestBody AdminInvitationModerationRequest requestBody,
            HttpServletRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Invitation moderated successfully",
                adminManagementService.moderateInvitation(authentication, invitationId, requestBody, request)
        ));
    }

    @PatchMapping("/invitations/{invitationId}/status")
    public ResponseEntity<ApiResponse<InvitationResponse>> updateInvitationStatus(
            Authentication authentication,
            @PathVariable Long invitationId,
            @Valid @RequestBody AdminInvitationStatusRequest requestBody,
            HttpServletRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Invitation status updated successfully",
                adminManagementService.updateInvitationStatus(authentication, invitationId, requestBody.getStatus(), request)
        ));
    }

    @PatchMapping("/invitations/{invitationId}/activate")
    public ResponseEntity<ApiResponse<InvitationResponse>> activateInvitation(
            Authentication authentication,
            @PathVariable Long invitationId,
            HttpServletRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Invitation activated successfully",
                adminManagementService.activateInvitation(authentication, invitationId, request)
        ));
    }

    @PatchMapping("/invitations/{invitationId}/deactivate")
    public ResponseEntity<ApiResponse<InvitationResponse>> deactivateInvitation(
            Authentication authentication,
            @PathVariable Long invitationId,
            HttpServletRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Invitation deactivated successfully",
                adminManagementService.deactivateInvitation(authentication, invitationId, request)
        ));
    }

    @GetMapping("/reports/users")
    public ResponseEntity<ApiResponse<AdminReportResponse>> usersReport() {
        return ResponseEntity.ok(ApiResponse.success("User report fetched successfully", adminManagementService.usersReport()));
    }

    @GetMapping("/reports/invitations")
    @io.swagger.v3.oas.annotations.Operation(summary = "Invitation report", description = "view=ledger selects the minimized versioned report contract with period/sort/metadata; omitted view retains the legacy response.")
    public ResponseEntity<ApiResponse<AdminReportResponse>> invitationsReport(
            Authentication authentication,
            @RequestParam(defaultValue = "legacy") String view,
            @org.springdoc.core.annotations.ParameterObject @org.springframework.web.bind.annotation.ModelAttribute com.koupreng.backend.admin.api.dto.AdminReportQuery query
    ) {
        if ("ledger".equals(view)) return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(ApiResponse.success("Invitation ledger", reportingService.report(authentication, "invitations", query)));
        if (!"legacy".equals(view) || query.getFrom() != null || query.getTo() != null || query.getDateDimension() != null || query.getSort() != null || query.getDirection() != null)
            throw new ApiException(HttpStatus.BAD_REQUEST, "Use view=ledger for reporting date/sort filters");
        return ResponseEntity.ok(ApiResponse.success("Invitation report fetched successfully",
                adminManagementService.invitationsReport(query.getEventType(), query.getStatus(), query.getModerationStatus(), query.getSearch(), query.getPage(), query.getSize())));
    }

    @GetMapping(value = "/reports/invitations/export", produces = "text/csv; charset=UTF-8")
    @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode="200",description="Complete legacy-header CSV attachment",content=@io.swagger.v3.oas.annotations.media.Content(mediaType="text/csv",schema=@io.swagger.v3.oas.annotations.media.Schema(type="string",format="binary")))
    public ResponseEntity<org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody> exportInvitationsCsv(
            Authentication authentication,
            @org.springdoc.core.annotations.ParameterObject @org.springframework.web.bind.annotation.ModelAttribute com.koupreng.backend.admin.api.dto.AdminReportQuery query
    ) {
        return AdminReportingController.download(reportExports, authentication, "invitations", "csv", query, true);
    }

    @GetMapping("/reports/payments")
    public ResponseEntity<ApiResponse<AdminReportResponse>> paymentsReport() {
        return ResponseEntity.ok(ApiResponse.success(
                "Payment report fetched successfully",
                adminManagementService.paymentsReport()
        ));
    }

    @GetMapping(value = "/reports/payments/export", produces = "text/csv; charset=UTF-8")
    @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode="200",description="Complete legacy-header CSV attachment",content=@io.swagger.v3.oas.annotations.media.Content(mediaType="text/csv",schema=@io.swagger.v3.oas.annotations.media.Schema(type="string",format="binary")))
    public ResponseEntity<org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody> exportPaymentsCsv(
            Authentication authentication,
            @org.springdoc.core.annotations.ParameterObject @org.springframework.web.bind.annotation.ModelAttribute com.koupreng.backend.admin.api.dto.AdminReportQuery query
    ) {
        return AdminReportingController.download(reportExports, authentication, "payments", "csv", query, true);
    }

    @GetMapping("/reports/rsvp")
    public ResponseEntity<ApiResponse<AdminReportResponse>> rsvpReport() {
        return ResponseEntity.ok(ApiResponse.success("RSVP report fetched successfully", adminManagementService.rsvpReport()));
    }

    @GetMapping("/reports/system")
    public ResponseEntity<ApiResponse<AdminReportResponse>> systemReport() {
        return ResponseEntity.ok(ApiResponse.success(
                "System report fetched successfully",
                adminManagementService.systemReport()
        ));
    }

        @GetMapping("/reports/platform")
        public ResponseEntity<ApiResponse<AdminReportResponse>> platformReport() {
                return ResponseEntity.ok(ApiResponse.success(
                                "Platform report fetched successfully",
                                adminManagementService.platformReport()
                ));
        }

    @GetMapping("/analytics/overview")
    public ResponseEntity<ApiResponse<AdminReportResponse>> analyticsOverview() {
        return ResponseEntity.ok(ApiResponse.success(
                "Admin analytics overview fetched successfully",
                adminManagementService.analyticsOverview()
        ));
    }

    @GetMapping("/analytics/revenue")
    public ResponseEntity<ApiResponse<AdminReportResponse>> analyticsRevenue() {
        return ResponseEntity.ok(ApiResponse.success(
                "Admin revenue analytics fetched successfully",
                adminManagementService.analyticsRevenue()
        ));
    }

    @GetMapping("/analytics/templates")
    public ResponseEntity<ApiResponse<AdminReportResponse>> analyticsTemplates() {
        return ResponseEntity.ok(ApiResponse.success(
                "Admin template analytics fetched successfully",
                adminManagementService.analyticsTemplates()
        ));
    }

    @GetMapping("/analytics/delivery")
    public ResponseEntity<ApiResponse<AdminReportResponse>> analyticsDelivery() {
        return ResponseEntity.ok(ApiResponse.success(
                "Admin delivery analytics fetched successfully",
                adminManagementService.analyticsDelivery()
        ));
    }

    @GetMapping("/analytics/rsvp")
    public ResponseEntity<ApiResponse<AdminReportResponse>> analyticsRsvp() {
        return ResponseEntity.ok(ApiResponse.success(
                "Admin RSVP analytics fetched successfully",
                adminManagementService.analyticsRsvp()
        ));
    }

    @GetMapping("/analytics/check-in")
    public ResponseEntity<ApiResponse<AdminReportResponse>> analyticsCheckIn() {
        return ResponseEntity.ok(ApiResponse.success(
                "Admin check-in analytics fetched successfully",
                adminManagementService.analyticsCheckIn()
        ));
    }

    @GetMapping("/system-health")
    public ResponseEntity<ApiResponse<AdminReportResponse>> systemHealth() {
        return ResponseEntity.ok(ApiResponse.success(
                "System health fetched successfully",
                adminManagementService.systemHealth()
        ));
    }

    @GetMapping("/audit-logs/recent")
    public ResponseEntity<ApiResponse<List<SystemAuditLogResponse>>> recentAuditLogs() {
        return ResponseEntity.ok(ApiResponse.success(
                "Recent audit logs fetched successfully",
                adminManagementService.recentAuditLogs()
        ));
    }

    @GetMapping("/alerts")
    public ResponseEntity<ApiResponse<AdminReportResponse>> alerts() {
        return ResponseEntity.ok(ApiResponse.success(
                "Admin alerts fetched successfully",
                adminManagementService.alerts()
        ));
    }

    @GetMapping("/system-logs")
    public ResponseEntity<ApiResponse<List<SystemAuditLogResponse>>> systemLogs() {
        return ResponseEntity.ok(ApiResponse.success("System logs fetched successfully", auditLogService.listLogs()));
    }

    @GetMapping("/packages")
    public ResponseEntity<ApiResponse<List<SubscriptionPackageResponse>>> listPackages() {
        return ResponseEntity.ok(ApiResponse.success(
                "Subscription packages fetched successfully",
                subscriptionService.listAllPackages()
        ));
    }

    @PostMapping("/packages")
    public ResponseEntity<ApiResponse<SubscriptionPackageResponse>> createPackage(
            @Valid @RequestBody SubscriptionPackageRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Subscription package created successfully",
                subscriptionService.createPackage(request)
        ));
    }

    @PutMapping("/packages/{packageId}")
    public ResponseEntity<ApiResponse<SubscriptionPackageResponse>> updatePackage(
            @PathVariable Long packageId,
            @Valid @RequestBody SubscriptionPackageRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest
    ) {
        var saved = subscriptionService.updatePackage(packageId, request);
        auditLogService.logAdminAction(authentication, "PACKAGE_REVISION_PUBLISHED", "PACKAGE", packageId,
            "Package revision published for new orders; existing purchased benefits preserved", httpRequest,
            Map.of("revision",saved.getRevision(),"code",saved.getCode(),"policy","NEW_ORDERS_ONLY"));
        return ResponseEntity.ok(ApiResponse.success("Subscription package updated successfully", saved));
    }

    @PatchMapping("/packages/{packageId}/activate")
    public ResponseEntity<ApiResponse<SubscriptionPackageResponse>> activatePackage(
            @PathVariable Long packageId
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Subscription package activated successfully",
                subscriptionService.activatePackage(packageId)
        ));
    }

    @PatchMapping("/packages/{packageId}/deactivate")
    public ResponseEntity<ApiResponse<SubscriptionPackageResponse>> deactivatePackage(
            @PathVariable Long packageId
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Subscription package deactivated successfully",
                subscriptionService.deactivatePackage(packageId)
        ));
    }

    @PatchMapping("/packages/{packageId}/toggle-visibility")
    public ResponseEntity<ApiResponse<SubscriptionPackageResponse>> toggleVisibility(
            @PathVariable Long packageId
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Subscription package visibility toggled successfully",
                subscriptionService.togglePublicVisibility(packageId)
        ));
    }

    @GetMapping("/payments")
    public ResponseEntity<ApiResponse<List<PaymentHistoryResponse>>> listAllPayments() {
        return ResponseEntity.ok(ApiResponse.success(
                "All payments fetched successfully",
                paymentHistoryService.listAll()
        ));
    }

    @GetMapping("/payments/{orderCode}")
    public ResponseEntity<ApiResponse<PaymentHistoryResponse>> getPayment(
            Authentication authentication,
            @PathVariable String orderCode
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Payment order fetched successfully",
                paymentHistoryService.get(authentication, orderCode)
        ));
    }

    @GetMapping("/payments/reconciliation")
    public ApiResponse<AdminReconciliationService.ReconciliationQueue> listEvidenceForReview(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success("Bank evidence for review", reconciliationService.listEvidenceForReview(page, size));
    }

    @GetMapping("/payments/{orderCode}/evidence")
    public ResponseEntity<ApiResponse<AdminPaymentEvidenceResponse>> getPaymentEvidence(
            @PathVariable String orderCode
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Payment reconciliation evidence fetched successfully",
                reconciliationService.getPaymentEvidence(orderCode)
        ));
    }

    @GetMapping("/subscriptions")
    public ResponseEntity<ApiResponse<List<AdminSubscriptionSummaryResponse>>> listCustomerSubscriptions() {
        return ResponseEntity.ok(ApiResponse.success(
                "Customer subscriptions fetched successfully",
                reconciliationService.listSubscriptions()
        ));
    }

    @PostMapping({"/payments/{orderCode}/confirm", "/payments/{orderCode}/reconcile"})
    public ResponseEntity<ApiResponse<PaymentConfirmResponse>> confirmPayment(
            @PathVariable String orderCode,
            Authentication authentication,
            @Valid @RequestBody LegacyBankVerification body
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Payment confirmed successfully",
                paymentHistoryService.confirmPayment(orderCode, body.amount(), authentication.getName(),
                        body.paywayTransactionId(), body.bankRecord())
        ));
    }

    public record LegacyBankVerification(
            @jakarta.validation.constraints.NotNull @jakarta.validation.constraints.DecimalMin("0.01") BigDecimal amount,
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 100) String paywayTransactionId,
            @Valid @jakarta.validation.constraints.NotNull
            com.koupreng.backend.payment.api.dto.BankRecordVerification bankRecord
    ) {}
}
