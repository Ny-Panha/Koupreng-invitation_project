package com.koupreng.backend.admin.application;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.koupreng.backend.admin.api.dto.AdminGrantCatalogItemResponse;
import com.koupreng.backend.admin.api.dto.AdminGrantSubscriptionRequest;
import com.koupreng.backend.admin.api.dto.AdminSubscriptionSummaryResponse;
import com.koupreng.backend.admin.infrastructure.persistence.AdminIdempotencyRecord;
import com.koupreng.backend.admin.infrastructure.persistence.AdminIdempotencyRepository;
import com.koupreng.backend.audit.application.AuditLogService;
import com.koupreng.backend.auth.infrastructure.session.UserAuthCacheService;
import com.koupreng.backend.entitlement.application.EntitlementService;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.subscription.application.PackageSnapshot;
import com.koupreng.backend.subscription.domain.Subscription;
import com.koupreng.backend.subscription.domain.SubscriptionPackage;
import com.koupreng.backend.subscription.infrastructure.persistence.SubscriptionPackageRepository;
import com.koupreng.backend.subscription.infrastructure.persistence.SubscriptionRepository;
import com.koupreng.backend.user.domain.AppUser;
import com.koupreng.backend.user.domain.Role;
import com.koupreng.backend.user.infrastructure.persistence.AppUserRepository;
import jakarta.servlet.http.HttpServletRequest;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Administrative complimentary subscription grant lifecycle service.
 * Never fabricates payments, ABA references, or cash revenue.
 */
@Service
public class AdminSubscriptionGrantService {

    private static final String SCOPE_GRANT = "ADMIN_SUBSCRIPTION_GRANT";
    private static final String PAYMENT_STATUS_NOT_REQUIRED = "NOT_REQUIRED";
    private static final String CONFIRM_SOURCE_ADMIN_GRANT = "ADMIN_GRANT";
    private static final String GRANT_SOURCE_ADMIN = "ADMIN_GRANT";
    private static final ZoneId BUSINESS_ZONE = ZoneId.of("Asia/Phnom_Penh");
    private static final DateTimeFormatter ORDER_DATE_FORMAT = DateTimeFormatter.ofPattern("yyMMdd")
            .withZone(BUSINESS_ZONE);

    private final SubscriptionPackageRepository packageRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final AppUserRepository userRepository;
    private final AdminIdempotencyRepository idempotencyRepository;
    private final AuditLogService auditLogService;
    private final UserAuthCacheService userAuthCacheService;
    private final ObjectMapper objectMapper;
    private final SecureRandom random = new SecureRandom();

    public AdminSubscriptionGrantService(
            SubscriptionPackageRepository packageRepository,
            SubscriptionRepository subscriptionRepository,
            AppUserRepository userRepository,
            AdminIdempotencyRepository idempotencyRepository,
            AuditLogService auditLogService,
            UserAuthCacheService userAuthCacheService,
            ObjectMapper objectMapper
    ) {
        this.packageRepository = packageRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.userRepository = userRepository;
        this.idempotencyRepository = idempotencyRepository;
        this.auditLogService = auditLogService;
        this.userAuthCacheService = userAuthCacheService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<AdminGrantCatalogItemResponse> catalog() {
        return packageRepository.findByActiveTrueOrderBySortOrderAscPriceAsc().stream()
                .filter(this::isGrantable)
                .map(plan -> new AdminGrantCatalogItemResponse(
                        plan.getId(),
                        plan.getRevision(),
                        plan.getCode(),
                        plan.getPackageName(),
                        plan.getDescription(),
                        plan.getPrice(),
                        plan.getCurrency(),
                        plan.getBillingInterval(),
                        plan.getDurationDays(),
                        plan.getMaxInvitations(),
                        plan.getMaxGuests(),
                        plan.getMaxGuestsPerInvitation(),
                        plan.getMaxTeamMembers(),
                        plan.isActive(),
                        plan.isPublicVisible(),
                        EntitlementService.featuresForPackage(plan, true).stream()
                                .map(Enum::name)
                                .collect(Collectors.toSet())
                ))
                .toList();
    }

    @Transactional
    public AdminSubscriptionSummaryResponse manageCustomerGrant(
            Authentication authentication,
            Long userId,
            AdminGrantSubscriptionRequest req,
            String headerIdempotencyKey,
            HttpServletRequest httpRequest
    ) {
        AppUser targetUser = userRepository.findForUpdateById(userId)
                .filter(u -> !u.isDeleted())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Customer not found"));
        if (targetUser.getRole() != Role.USER) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "ONLY_CUSTOMERS_ELIGIBLE",
                    "Subscription plan grants apply to customer (USER) accounts only");
        }

        Long actorId = parseActorId(authentication);
        String key = trimToNull(req.idempotencyKey() != null ? req.idempotencyKey() : headerIdempotencyKey);
        if (key != null) {
            if (actorId == null) throw new ApiException(HttpStatus.FORBIDDEN, "Administrator identity is required");
            key = actorId + ":" + userId + ":" + key;
            var existing = idempotencyRepository.findByScopeAndIdempotencyKey(SCOPE_GRANT, key);
            if (existing.isPresent()) {
                try {
                    return objectMapper.readValue(existing.get().getResponseJson(), AdminSubscriptionSummaryResponse.class);
                } catch (Exception ex) {
                    throw new ApiException(HttpStatus.CONFLICT, "Grant receipt unavailable. Inspect the customer's subscriptions.");
                }
            }
        }
        String actorLabel = authentication != null ? authentication.getName() : "admin";
        String action = normalizeAction(req.action());
        String reason = requireReason(req.reason());
        Instant now = Instant.now();

        List<Subscription> activeRows = subscriptionRepository.findGrantLifecycleForUpdate(userId, now);
        var effective = activeRows.stream().filter(row -> PackageSnapshot.eligible(row, now)).toList();
        Subscription currentActive = effective.stream().filter(row -> "PAID".equals(row.getPaymentStatus())).findFirst()
                .orElse(effective.isEmpty() ? null : effective.getFirst());

        AdminSubscriptionSummaryResponse result;
        if ("REVOKE".equals(action)) {
            Subscription currentGrant = activeRows.stream().filter(PackageSnapshot::isAdminGrant).findFirst().orElse(null);
            result = revokeCurrent(authentication, targetUser, currentGrant, actorId, reason, now, httpRequest);
        } else if ("EXTEND".equals(action)) {
            result = extendCurrent(authentication, targetUser, currentActive, req.durationDays(), actorId, reason, now, httpRequest);
        } else {
            result = assignOrTransition(authentication, targetUser, activeRows, currentActive, action,
                    req.packageId(), req.startDate(), req.durationDays(), reason, actorId, actorLabel, now, httpRequest);
        }

        if (userAuthCacheService != null) {
            userAuthCacheService.evict(userId);
        }

        if (key != null && idempotencyRepository != null) {
            try {
                AdminIdempotencyRecord record = new AdminIdempotencyRecord();
                record.setScope(SCOPE_GRANT);
                record.setIdempotencyKey(key);
                record.setActorUserId(actorId != null ? actorId : 0L);
                record.setResourceId(result.id());
                record.setResponseJson(objectMapper.writeValueAsString(result));
                record.setCreatedAt(now);
                idempotencyRepository.save(record);
            } catch (DataIntegrityViolationException ignored) {
                // Race winner already persisted
            } catch (Exception ignored) {
                // Do not fail valid grant if serialization helper misses
            }
        }
        return result;
    }

    @Transactional
    public AdminSubscriptionSummaryResponse grantInsideCreation(
            Authentication authentication,
            AppUser customer,
            Long packageId,
            Integer durationDays,
            String reason,
            HttpServletRequest httpRequest
    ) {
        Long actorId = parseActorId(authentication);
        String actorLabel = authentication != null ? authentication.getName() : "admin";
        String safeReason = requireReason(reason);
        return assignOrTransition(authentication, customer, List.of(), null, "GRANT_IMMEDIATE",
                packageId, null, durationDays, safeReason, actorId, actorLabel, Instant.now(), httpRequest);
    }

    private AdminSubscriptionSummaryResponse revokeCurrent(
            Authentication authentication,
            AppUser targetUser,
            Subscription currentActive,
            Long actorId,
            String reason,
            Instant now,
            HttpServletRequest httpRequest
    ) {
        if (currentActive == null) {
            throw new ApiException(HttpStatus.CONFLICT, "NO_ACTIVE_SUBSCRIPTION", "Customer does not have an active subscription to revoke");
        }
        if (!PackageSnapshot.isAdminGrant(currentActive)) {
            throw new ApiException(HttpStatus.CONFLICT, "PAID_SUBSCRIPTION_PROTECTED",
                    "Paid subscriptions cannot be revoked via administrative grant controls");
        }
        currentActive.setActive(false);
        currentActive.setStatus("REVOKED");
        currentActive.setRevokedAt(now);
        currentActive.setRevokedByAdminId(actorId);
        currentActive.setRevokeReason(reason);
        subscriptionRepository.saveAndFlush(currentActive);
        auditLogService.logAdminAction(authentication, "ADMIN_SUBSCRIPTION_REVOKED", "SUBSCRIPTION", currentActive.getId(),
                "Revoked complimentary admin grant without deleting customer invitations", httpRequest,
                Map.of("userId", targetUser.getId(), "reason", reason));
        return toSummary(currentActive, targetUser);
    }

    private AdminSubscriptionSummaryResponse extendCurrent(
            Authentication authentication,
            AppUser targetUser,
            Subscription currentActive,
            Integer durationDays,
            Long actorId,
            String reason,
            Instant now,
            HttpServletRequest httpRequest
    ) {
        if (currentActive == null) {
            throw new ApiException(HttpStatus.CONFLICT, "NO_ACTIVE_SUBSCRIPTION", "Customer does not have an active subscription to extend");
        }
        if (!PackageSnapshot.isAdminGrant(currentActive)) {
            throw new ApiException(HttpStatus.CONFLICT, "PAID_SUBSCRIPTION_PROTECTED",
                    "Paid subscriptions cannot be extended via complimentary grant controls");
        }
        int addDays = durationDays != null ? durationDays : 30;
        if (addDays < 1 || addDays > 3650) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DURATION", "Extension duration must be between 1 and 3650 days");
        }
        Instant baseline = currentActive.getEndDate() != null && currentActive.getEndDate().isAfter(now)
                ? currentActive.getEndDate()
                : now;
        Instant nextEnd = baseline.plusSeconds(addDays * 86_400L);
        currentActive.setEndDate(nextEnd);
        currentActive.setGrantReason(reason);
        Subscription saved = subscriptionRepository.saveAndFlush(currentActive);
        auditLogService.logAdminAction(authentication, "ADMIN_SUBSCRIPTION_EXTENDED", "SUBSCRIPTION", saved.getId(),
                "Extended subscription access by " + addDays + " days", httpRequest,
                Map.of("userId", targetUser.getId(), "addedDays", addDays, "newEndDate", nextEnd.toString(), "reason", reason));
        return toSummary(saved, targetUser);
    }

    private AdminSubscriptionSummaryResponse assignOrTransition(
            Authentication authentication,
            AppUser targetUser,
            List<Subscription> activeRows,
            Subscription currentActive,
            String action,
            Long packageId,
            Instant requestedStart,
            Integer requestedDurationDays,
            String reason,
            Long actorId,
            String actorLabel,
            Instant now,
            HttpServletRequest httpRequest
    ) {
        if (packageId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PACKAGE_REQUIRED", "Package ID is required");
        }
        SubscriptionPackage plan = packageRepository.findByIdAndActiveTrue(packageId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PACKAGE_NOT_FOUND", "Selected package is inactive or missing"));
        if (!isGrantable(plan)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PLAN_NOT_GRANTABLE", "Select an eligible paid-tier plan");
        }

        boolean scheduleAfterPaid = "SCHEDULE_AFTER_CURRENT".equals(action);
        if (currentActive != null && !PackageSnapshot.isAdminGrant(currentActive) && !scheduleAfterPaid) {
            throw new ApiException(HttpStatus.CONFLICT, "ACTIVE_PAID_SUBSCRIPTION_PROTECTED",
                    "Customer has an active paid subscription (" + safePlanName(currentActive)
                            + "). Schedule after expiry to protect paid access.");
        }

        int days = resolveDurationDays(requestedDurationDays, plan);
        Instant start = now;
        boolean activateImmediately = true;

        if (scheduleAfterPaid) {
            if (currentActive != null && currentActive.getEndDate() == null) {
                throw new ApiException(HttpStatus.CONFLICT, "The current subscription has no scheduled expiry.");
            }
            Instant anchor = currentActive != null && currentActive.getEndDate() != null && currentActive.getEndDate().isAfter(now)
                    ? currentActive.getEndDate()
                    : (requestedStart != null && requestedStart.isAfter(now) ? requestedStart : now);
            start = anchor;
            activateImmediately = !start.isAfter(now);
        } else if (requestedStart != null && requestedStart.isAfter(now)) {
            start = requestedStart;
            activateImmediately = false;
        }

        if (!activateImmediately && currentActive != null
                && (currentActive.getEndDate() == null || start.isBefore(currentActive.getEndDate()))) {
            throw new ApiException(HttpStatus.CONFLICT, "GRANT_WINDOW_OVERLAPS_CURRENT",
                    "Choose a start date at or after the current subscription ends.");
        }
        Instant end = start.plusSeconds(days * 86_400L);
        if (!activateImmediately && activeRows.stream().anyMatch(row -> "SCHEDULED".equals(row.getStatus()))) {
            throw new ApiException(HttpStatus.CONFLICT, "SCHEDULED_GRANT_EXISTS", "Revoke the scheduled grant before scheduling a replacement.");
        }

        if (activateImmediately && !activeRows.isEmpty()) {
            for (Subscription prev : activeRows) {
                prev.setActive(false);
                prev.setStatus(prev.getEndDate() != null && !prev.getEndDate().isAfter(now) ? "EXPIRED" : "REPLACED");
            }
            subscriptionRepository.flush();
        }

        Subscription grant = new Subscription();
        grant.setUser(targetUser);
        grant.setSubscriptionPackage(plan);
        grant.setBenefitsSnapshot(PackageSnapshot.capture(plan));
        grant.setStartDate(start);
        grant.setEndDate(end);
        grant.setOrderCode(uniqueGrantCode());
        grant.setAmount(BigDecimal.ZERO);
        grant.setPaidAmount(null);
        grant.setCurrency(plan.getCurrency() != null ? plan.getCurrency() : "USD");
        grant.setProvider(GRANT_SOURCE_ADMIN);
        grant.setPaymentStatus(PAYMENT_STATUS_NOT_REQUIRED);
        grant.setPaywayTransactionId(null);
        grant.setPaywayApprovalCode(null);
        grant.setConfirmSource(CONFIRM_SOURCE_ADMIN_GRANT);
        grant.setConfirmedBy(actorLabel);
        grant.setConfirmedAt(now);
        grant.setGrantSource(GRANT_SOURCE_ADMIN);
        grant.setGrantReason(reason);
        grant.setGrantedByAdminId(actorId);
        grant.setActive(activateImmediately);
        grant.setStatus(activateImmediately ? "ACTIVE" : "SCHEDULED");

        Subscription saved = subscriptionRepository.saveAndFlush(grant);
        auditLogService.logAdminAction(authentication, "ADMIN_SUBSCRIPTION_GRANTED", "SUBSCRIPTION", saved.getId(),
                "Granted non-revenue " + plan.getCode() + " plan (" + action + ")", httpRequest,
                Map.of(
                        "userId", targetUser.getId(),
                        "packageId", plan.getId(),
                        "packageCode", plan.getCode(),
                        "revision", plan.getRevision(),
                        "priorPlan", currentActive != null ? safePlanCode(currentActive) : "FREE",
                        "startDate", start.toString(),
                        "endDate", end.toString(),
                        "reason", reason,
                        "grantSource", GRANT_SOURCE_ADMIN
                ));
        return toSummary(saved, targetUser);
    }

    private int resolveDurationDays(Integer requested, SubscriptionPackage plan) {
        if (requested != null) {
            if (requested < 1 || requested > 3650) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DURATION", "Duration must be between 1 and 3650 days");
            }
            return requested;
        }
        Integer planDays = plan.getDurationDays();
        return (planDays != null && planDays > 0) ? planDays : 365;
    }

    private String normalizeAction(String raw) {
        String val = raw == null ? "GRANT_IMMEDIATE" : raw.trim().toUpperCase(Locale.ROOT);
        if (!Set.of("GRANT_IMMEDIATE", "UPGRADE", "DOWNGRADE", "EXTEND", "SCHEDULE_AFTER_CURRENT", "REVOKE").contains(val)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_GRANT_ACTION", "Unsupported grant lifecycle action: " + raw);
        }
        return val;
    }

    private String requireReason(String reason) {
        if (reason == null || reason.trim().length() < 3) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "GRANT_REASON_REQUIRED", "A concise reason (min 3 characters) is required");
        }
        return reason.trim();
    }

    private boolean isGrantable(SubscriptionPackage plan) {
        String code = plan.getCode();
        return code != null && !"FREE".equalsIgnoreCase(code) && !code.toUpperCase(Locale.ROOT).startsWith("DEV_");
    }

    private String uniqueGrantCode() {
        String date = ORDER_DATE_FORMAT.format(Instant.now());
        for (int attempt = 0; attempt < 80; attempt++) {
            String candidate = "GRT" + date + (random.nextInt(9000) + 1000);
            if (!subscriptionRepository.existsByOrderCode(candidate)) {
                return candidate;
            }
        }
        throw new ApiException(HttpStatus.CONFLICT, "Could not generate grant reference code");
    }

    private Long parseActorId(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) return null;
        try {
            return Long.valueOf(authentication.getName());
        } catch (NumberFormatException ignored) {
            return userRepository.findByEmailIgnoreCase(authentication.getName()).map(AppUser::getId).orElse(null);
        }
    }

    private String safePlanName(Subscription s) {
        try {
            return PackageSnapshot.resolve(s).getPackageName();
        } catch (Exception ignored) {
            return s.getSubscriptionPackage() != null ? s.getSubscriptionPackage().getPackageName() : "Active Plan";
        }
    }

    private String safePlanCode(Subscription s) {
        try {
            return PackageSnapshot.resolve(s).getCode();
        } catch (Exception ignored) {
            return s.getSubscriptionPackage() != null ? s.getSubscriptionPackage().getCode() : "UNKNOWN";
        }
    }

    private AdminSubscriptionSummaryResponse toSummary(Subscription sub, AppUser user) {
        boolean effective = PackageSnapshot.eligible(sub, Instant.now());
        SubscriptionPackage plan;
        try {
            plan = PackageSnapshot.resolve(sub);
        } catch (Exception ignored) {
            plan = sub.getSubscriptionPackage();
        }
        return new AdminSubscriptionSummaryResponse(
                sub.getId(),
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                plan != null ? plan.getId() : null,
                plan != null ? plan.getCode() : null,
                plan != null ? plan.getPackageName() : "Subscription Package",
                sub.getOrderCode(),
                sub.getAmount(),
                sub.getCurrency(),
                effective ? "ACTIVE" : sub.getStatus(),
                sub.getPaymentStatus(),
                "ADMIN_GRANT",
                effective,
                sub.getStartDate(),
                sub.getEndDate(),
                sub.getConfirmSource(),
                sub.getConfirmedBy(),
                sub.getCreatedAt(),
                sub.getGrantSource(),
                sub.getGrantReason(),
                sub.getGrantedByAdminId(),
                sub.getRevokedAt(),
                sub.getRevokeReason()
        );
    }

    private String trimToNull(String val) {
        return val == null || val.isBlank() ? null : val.trim();
    }
}
