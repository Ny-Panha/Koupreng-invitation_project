package com.koupreng.backend.admin.application;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.koupreng.backend.admin.api.dto.AdminAccountPage;
import com.koupreng.backend.subscription.application.PackageSnapshot;
import com.koupreng.backend.subscription.infrastructure.persistence.SubscriptionRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import com.koupreng.backend.admin.api.dto.AdminActivationResetRequest;
import com.koupreng.backend.admin.api.dto.AdminCreateCustomerRequest;
import com.koupreng.backend.admin.api.dto.AdminCustomerProvisioningResponse;
import com.koupreng.backend.admin.api.dto.AdminSubscriptionSummaryResponse;
import com.koupreng.backend.admin.api.dto.AdminUserResponse;
import com.koupreng.backend.admin.infrastructure.persistence.AdminIdempotencyRecord;
import com.koupreng.backend.admin.infrastructure.persistence.AdminIdempotencyRepository;
import com.koupreng.backend.audit.application.AuditLogService;
import com.koupreng.backend.auth.infrastructure.session.UserAuthCacheService;
import com.koupreng.backend.shared.config.AppProperties;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.user.domain.AppUser;
import com.koupreng.backend.user.domain.PhoneNormalizer;
import com.koupreng.backend.user.domain.Role;
import com.koupreng.backend.user.infrastructure.persistence.AppUserRepository;
import jakarta.servlet.http.HttpServletRequest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Provisioning workflow for normal customer accounts (Role.USER strictly enforced).
 * Supports email-only, phone-only (+855 normalized), and dual identifiers with
 * time-limited temporary passwords requiring password rotation at first sign-in.
 */
@Service
public class AdminCustomerProvisioningService {

    private static final Logger log = LoggerFactory.getLogger(AdminCustomerProvisioningService.class);
    private static final String SCOPE_CUSTOMER = "ADMIN_CUSTOMER_CREATE";
    private static final int DEFAULT_TEMP_VALID_HOURS = 24;
    private static final String UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    private static final String LOWER = "abcdefghijkmnopqrstuvwxyz";
    private static final String DIGITS = "23456789";
    private static final String SYMBOLS = "!@#$%";
    private static final String ALL = UPPER + LOWER + DIGITS + SYMBOLS;

    private final AppUserRepository userRepository;
    private final SubscriptionRepository subscriptions;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;
    private final UserAuthCacheService userAuthCacheService;
    private final AdminSubscriptionGrantService subscriptionGrantService;
    private final AdminIdempotencyRepository idempotencyRepository;
    private final AppProperties appProperties;
    private final ObjectMapper objectMapper;
    private final SecureRandom secureRandom = new SecureRandom();

    public AdminCustomerProvisioningService(
            AppUserRepository userRepository,
            SubscriptionRepository subscriptions,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService,
            UserAuthCacheService userAuthCacheService,
            AdminSubscriptionGrantService subscriptionGrantService,
            AdminIdempotencyRepository idempotencyRepository,
            AppProperties appProperties,
            ObjectMapper objectMapper
    ) {
        this.userRepository = userRepository;
        this.subscriptions = subscriptions;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
        this.userAuthCacheService = userAuthCacheService;
        this.subscriptionGrantService = subscriptionGrantService;
        this.idempotencyRepository = idempotencyRepository;
        this.appProperties = appProperties;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public AdminAccountPage directory(String role, String status, String search, int page, int size) {
        String term = trimToNull(search);
        if (term != null) {
            term = "%" + term.toLowerCase(Locale.ROOT).replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
        }
        var rows = userRepository.findAdminDirectory(role == null ? null : Role.valueOf(role), status, term,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt", "id")));
        var counts = userRepository.directoryCounts();
        var accounts = new LinkedHashMap<Long, AdminUserResponse>();
        rows.forEach(user -> accounts.put(user.getId(), AdminUserResponse.from(user)));
        if (!accounts.isEmpty()) {
            Instant now = Instant.now();
            for (var subscription : subscriptions.findCurrentForDirectory(List.copyOf(accounts.keySet()), now)) {
                var account = accounts.get(subscription.getUser().getId());
                if (account.getSubscriptionSource() != null || !PackageSnapshot.eligible(subscription, now)) continue;
                account.setSubscriptionSource(PackageSnapshot.isAdminGrant(subscription) ? "ADMIN_GRANT" : "PAID_ORDER");
                account.setSubscriptionExpiresAt(subscription.getEndDate());
                try {
                    var plan = PackageSnapshot.resolve(subscription);
                    account.setActivePlanCode(plan.getCode());
                    account.setActivePlanName(plan.getPackageName());
                } catch (ApiException unavailable) {
                    log.debug("Plan snapshot unavailable for subscription {}", subscription.getId());
                }
            }
        }
        return new AdminAccountPage(List.copyOf(accounts.values()), rows.getTotalElements(), rows.getTotalPages(),
                counts.getTotal(), counts.getActive(), counts.getStaff());
    }

    @Transactional
    public AdminCustomerProvisioningResponse provisionCustomer(
            Authentication authentication,
            AdminCreateCustomerRequest req,
            String headerIdempotencyKey,
            HttpServletRequest httpRequest
    ) {
        Long actorId = parseActorId(authentication);
        String key = trimToNull(req.idempotencyKey() != null ? req.idempotencyKey() : headerIdempotencyKey);
        if (key != null) {
            if (actorId == null || userRepository.findForUpdateById(actorId).isEmpty()) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Administrator identity is required");
            }
            key = actorId + ":" + key;
            Optional<AdminIdempotencyRecord> existing = idempotencyRepository.findByScopeAndIdempotencyKey(SCOPE_CUSTOMER, key);
            if (existing.isPresent()) {
                return replaySafeReceipt(existing.get());
            }
        }

        String fullName = req.fullName() == null ? "" : req.fullName().trim();
        if (fullName.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "CUSTOMER_NAME_REQUIRED", "Customer full name is required");
        }

        String email = normalizeEmail(req.email());
        String rawPhone = trimToNull(req.phone());
        String phone = rawPhone == null ? null : PhoneNormalizer.normalize(rawPhone);
        if (rawPhone != null && phone == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PHONE", "Phone number format is invalid. Use Cambodia (+855/0xx) or E.164 international format.");
        }
        if (email == null && phone == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "IDENTIFIER_REQUIRED", "Provide an email address, a phone number, or both");
        }

        String syntheticDomain = appProperties.getOauth().getTelegram().getEmailDomain();
        if (email != null && syntheticDomain != null && email.endsWith("@" + syntheticDomain.trim().toLowerCase(Locale.ROOT))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "AUTH_RESERVED_EMAIL_DOMAIN", "Reserved internal identity domain cannot be assigned");
        }

        if (email != null && userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_ALREADY_REGISTERED", "An account with this email address already exists");
        }
        if (phone != null) {
            for (String candidate : PhoneNormalizer.lookupCandidates(phone)) {
                if (userRepository.existsByPhone(candidate)) {
                    throw new ApiException(HttpStatus.CONFLICT, "PHONE_ALREADY_REGISTERED", "An account with this phone number already exists");
                }
            }
        }

        String rawTempPassword = resolveTempPassword(req.passwordMode(), req.temporaryPassword());
        int validHours = req.tempPasswordValidHours() != null ? req.tempPasswordValidHours() : DEFAULT_TEMP_VALID_HOURS;
        Instant expiresAt = Instant.now().plus(validHours, ChronoUnit.HOURS);
        AppUser customer = new AppUser();
        customer.setFullName(fullName);
        customer.setEmail(email);
        customer.setPhone(phone);
        customer.setPasswordHash(passwordEncoder.encode(rawTempPassword));
        customer.setRole(Role.USER); // Unconditionally normal customer role; caller cannot escalate.
        customer.setStatus(AppUser.STATUS_ACTIVE);
        customer.setAccountSource(AppUser.SOURCE_ADMIN_CREATED);
        customer.setMustChangePassword(true);
        customer.setTempPasswordExpiresAt(expiresAt);
        customer.setCreatedByAdminId(actorId);

        AppUser saved;
        try {
            saved = userRepository.saveAndFlush(customer);
        } catch (DataIntegrityViolationException conflict) {
            throw new ApiException(HttpStatus.CONFLICT, "ACCOUNT_ALREADY_EXISTS", "Customer identifier is already registered");
        }

        AdminSubscriptionSummaryResponse subscription = null;
        if (req.packageId() != null) {
            subscription = subscriptionGrantService.grantInsideCreation(
                    authentication, saved, req.packageId(), req.durationDays(), req.grantReason(), httpRequest);
        }

        AdminUserResponse userDto = AdminUserResponse.from(saved);
        if (subscription != null) {
            userDto.setActivePlanCode(subscription.packageCode());
            userDto.setActivePlanName(subscription.packageName());
            userDto.setSubscriptionSource(subscription.grantSource());
            userDto.setSubscriptionExpiresAt(subscription.endDate());
        }

        List<String> identifiers = new ArrayList<>(2);
        if (saved.getEmail() != null) identifiers.add(saved.getEmail());
        if (saved.getPhone() != null) identifiers.add(saved.getPhone());

        Map<String, Object> auditMeta = new LinkedHashMap<>();
        auditMeta.put("customerId", saved.getId());
        auditMeta.put("hasEmail", saved.getEmail() != null);
        auditMeta.put("hasPhone", saved.getPhone() != null);
        auditMeta.put("grantedPlanCode", subscription != null ? subscription.packageCode() : "FREE_DEFAULT");
        auditLogService.logAdminAction(authentication, "CUSTOMER_PROVISIONED", "USER", saved.getId(),
                "Provisioned customer with a temporary credential", httpRequest, auditMeta);

        AdminCustomerProvisioningResponse safeSnapshot = new AdminCustomerProvisioningResponse(
                userDto,
                subscription,
                List.copyOf(identifiers),
                "PENDING_FIRST_LOGIN_PASSWORD_CHANGE",
                "DIRECT_ADMIN_HANDOFF",
                expiresAt,
                null,
                false,
                true
        );

        if (key != null && idempotencyRepository != null) {
            try {
                AdminIdempotencyRecord record = new AdminIdempotencyRecord();
                record.setScope(SCOPE_CUSTOMER);
                record.setIdempotencyKey(key);
                record.setActorUserId(actorId != null ? actorId : 0L);
                record.setResourceId(saved.getId());
                record.setResponseJson(objectMapper.writeValueAsString(safeSnapshot));
                record.setCreatedAt(Instant.now());
                idempotencyRepository.save(record);
            } catch (DataIntegrityViolationException ignored) {
                // Race winner already persisted
            } catch (Exception ignored) {
                // Safe non-fatal idempotency write guard
            }
        }

        return new AdminCustomerProvisioningResponse(
                userDto,
                subscription,
                List.copyOf(identifiers),
                "PENDING_FIRST_LOGIN_PASSWORD_CHANGE",
                "DIRECT_ADMIN_HANDOFF",
                expiresAt,
                rawTempPassword,
                true,
                false
        );
    }

    @Transactional
    public AdminCustomerProvisioningResponse resetActivationCredential(
            Authentication authentication,
            Long userId,
            AdminActivationResetRequest req,
            HttpServletRequest httpRequest
    ) {
        AppUser target = userRepository.findForUpdateById(userId)
                .filter(u -> !u.isDeleted())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Customer not found"));

        if (target.getRole() != Role.USER) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ADMIN_CREDENTIAL_RESET_FORBIDDEN",
                    "Temporary credential handoff reset applies to customer accounts only");
        }
        if (!target.isActive()) {
            throw new ApiException(HttpStatus.CONFLICT, "ACCOUNT_DISABLED", "Activate the customer account before issuing a temporary credential");
        }

        String rawTempPassword = resolveTempPassword(
                req != null ? req.passwordMode() : null,
                req != null ? req.temporaryPassword() : null);
        int validHours = (req != null && req.tempPasswordValidHours() != null)
                ? req.tempPasswordValidHours() : DEFAULT_TEMP_VALID_HOURS;
        Instant expiresAt = Instant.now().plus(validHours, ChronoUnit.HOURS);

        target.setPasswordHash(passwordEncoder.encode(rawTempPassword));
        target.setMustChangePassword(true);
        target.setTempPasswordExpiresAt(expiresAt);
        target.incrementTokenVersion();
        AppUser saved = userRepository.saveAndFlush(target);
        if (userAuthCacheService != null) {
            userAuthCacheService.evict(saved.getId());
        }

        List<String> identifiers = new ArrayList<>(2);
        if (saved.getEmail() != null) identifiers.add(saved.getEmail());
        if (saved.getPhone() != null) identifiers.add(saved.getPhone());

        auditLogService.logAdminAction(authentication, "CUSTOMER_ACTIVATION_CREDENTIAL_RESET", "USER", saved.getId(),
                "Issued new temporary activation password and invalidated active sessions", httpRequest,
                Map.of("reason", req != null && req.reason() != null ? req.reason() : "Admin reset",
                        "expiresAt", expiresAt.toString()));

        return new AdminCustomerProvisioningResponse(
                AdminUserResponse.from(saved),
                null,
                List.copyOf(identifiers),
                "PENDING_FIRST_LOGIN_PASSWORD_CHANGE",
                "DIRECT_ADMIN_HANDOFF",
                expiresAt,
                rawTempPassword,
                true,
                false
        );
    }

    private AdminCustomerProvisioningResponse replaySafeReceipt(AdminIdempotencyRecord record) {
        try {
            return objectMapper.readValue(record.getResponseJson(), AdminCustomerProvisioningResponse.class);
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.CONFLICT, "IDEMPOTENCY_REPLAY_UNAVAILABLE", "Account was already provisioned; inspect customer record.");
        }
    }

    private String resolveTempPassword(String mode, String manualPassword) {
        if ("MANUAL".equalsIgnoreCase(mode)) {
            requirePasswordPolicy(manualPassword);
            return manualPassword;
        }
        if (mode != null && !"GENERATED".equalsIgnoreCase(mode)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported temporary password mode");
        }
        return generateTemporaryPassword();
    }

    private String generateTemporaryPassword() {
        char[] chars = new char[14];
        chars[0] = UPPER.charAt(secureRandom.nextInt(UPPER.length()));
        chars[1] = LOWER.charAt(secureRandom.nextInt(LOWER.length()));
        chars[2] = DIGITS.charAt(secureRandom.nextInt(DIGITS.length()));
        chars[3] = SYMBOLS.charAt(secureRandom.nextInt(SYMBOLS.length()));
        for (int i = 4; i < chars.length; i++) {
            chars[i] = ALL.charAt(secureRandom.nextInt(ALL.length()));
        }
        for (int i = chars.length - 1; i > 0; i--) {
            int j = secureRandom.nextInt(i + 1);
            char tmp = chars[i];
            chars[i] = chars[j];
            chars[j] = tmp;
        }
        return new String(chars);
    }

    private void requirePasswordPolicy(String password) {
        if (password == null || password.length() < 8
                || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Password must be at least 8 characters and at most 72 UTF-8 bytes");
        }
        if (!password.chars().anyMatch(Character::isLowerCase)
                || !password.chars().anyMatch(Character::isDigit)
                || !password.chars().anyMatch(Character::isUpperCase)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Password must include uppercase, lowercase, and numeric characters");
        }
    }

    private String normalizeEmail(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim().toLowerCase(Locale.ROOT);
    }

    private Long parseActorId(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) return null;
        try {
            return Long.valueOf(authentication.getName());
        } catch (NumberFormatException ignored) {
            return userRepository.findByEmailIgnoreCase(authentication.getName()).map(AppUser::getId).orElse(null);
        }
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
