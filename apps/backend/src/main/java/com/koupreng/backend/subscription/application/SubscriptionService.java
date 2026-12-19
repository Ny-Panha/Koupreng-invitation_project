package com.koupreng.backend.subscription.application;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Set;
import java.util.Locale;
import java.util.Map;

import com.koupreng.backend.payment.infrastructure.config.PaymentProperties;
import com.koupreng.backend.payment.application.PaymentEvidenceService;
import com.koupreng.backend.payment.application.HostedAbaCheckout;
import com.koupreng.backend.payment.application.HostedPayWaySettlement;
import com.koupreng.backend.payment.infrastructure.persistence.HostedPaymentIntents;
import com.koupreng.backend.payment.application.PaymentMilestones;
import com.koupreng.backend.payment.application.webhook.PaymentWebhookEvent.Type;
import com.koupreng.backend.payment.domain.PaymentEvidence;
import com.koupreng.backend.notification.application.PaymentNotificationService;
import com.koupreng.backend.payment.infrastructure.persistence.TemplatePaymentOrderRepository;
import com.koupreng.backend.payment.api.dto.PaymentConfirmResponse;
import com.koupreng.backend.payment.domain.PaymentStatus;
import com.koupreng.backend.payment.api.dto.ConfirmPaymentRequest;
import com.koupreng.backend.audit.application.AuditLogService;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.subscription.api.dto.PublicPackageResponse;
import com.koupreng.backend.subscription.api.dto.SubscriptionPackageResponse;
import com.koupreng.backend.subscription.api.dto.SubscriptionPackageRequest;
import com.koupreng.backend.user.domain.Role;
import com.koupreng.backend.subscription.api.dto.SubscriptionPaymentDetectionResponse;
import com.koupreng.backend.subscription.api.dto.SubscriptionPurchaseRequest;
import com.koupreng.backend.subscription.api.dto.SubscriptionResponse;
import com.koupreng.backend.subscription.api.dto.TelegramDetectSubscriptionPaymentRequest;
import com.koupreng.backend.subscription.domain.Subscription;
import com.koupreng.backend.subscription.domain.SubscriptionPackage;
import com.koupreng.backend.subscription.domain.SubscriptionPaymentDetectionStatus;
import com.koupreng.backend.subscription.infrastructure.persistence.SubscriptionPackageRepository;
import com.koupreng.backend.subscription.infrastructure.persistence.SubscriptionRepository;
import com.koupreng.backend.subscription.infrastructure.payment.SubscriptionPaymentPlanResolver;
import com.koupreng.backend.subscription.infrastructure.payment.SubscriptionPaymentPlanResolver.SubscriptionPaymentPlan;
import com.koupreng.backend.user.application.CurrentUserService;
import com.koupreng.backend.user.domain.AppUser;
import com.koupreng.backend.user.infrastructure.persistence.AppUserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SubscriptionService {

    private static final String PAYMENT_STATUS_PAID = "PAID";
    private static final String PAYMENT_STATUS_PENDING = "PENDING";
    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String STATUS_PENDING_PAYMENT = "PENDING_PAYMENT";
    private static final String STATUS_EXPIRED = "EXPIRED";
    private static final String STATUS_REVIEW_REQUIRED = "REVIEW_REQUIRED";
    private static final String CONFIRM_SOURCE_MANUAL_ADMIN = "MANUAL_ADMIN";
    private static final String CONFIRM_SOURCE_TELEGRAM_ADMIN = "TELEGRAM_ADMIN_DETECT";
    private static final String CONFIRM_SOURCE_PAYWAY_TELEGRAM = "PAYWAY_TELEGRAM";
    private static final ZoneId BUSINESS_ZONE = ZoneId.of("Asia/Phnom_Penh");
    private static final DateTimeFormatter ORDER_DATE_FORMAT = DateTimeFormatter.ofPattern("yyMMdd")
            .withZone(BUSINESS_ZONE);

    private final SubscriptionPackageRepository packageRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final CurrentUserService currentUserService;
    private final PaymentProperties paymentProperties;
    private final AuditLogService auditLogService;
    private final SubscriptionPaymentPlanResolver paymentPlanResolver;
    private final TemplatePaymentOrderRepository templatePaymentOrderRepository;
    private final AppUserRepository userRepository;
    private final PaymentEvidenceService evidenceService;
    private final PaymentNotificationService paymentNotifications;
    private final SecureRandom random = new SecureRandom();

    @org.springframework.beans.factory.annotation.Autowired
    private HostedAbaCheckout hostedCheckout;

    @org.springframework.beans.factory.annotation.Autowired
    private HostedPaymentIntents hostedIntents;

    @org.springframework.beans.factory.annotation.Autowired
    private PaymentMilestones milestones;

    @org.springframework.beans.factory.annotation.Autowired
    public SubscriptionService(
            SubscriptionPackageRepository packageRepository,
            SubscriptionRepository subscriptionRepository,
            CurrentUserService currentUserService,
            PaymentProperties paymentProperties,
            AuditLogService auditLogService,
            SubscriptionPaymentPlanResolver paymentPlanResolver,
            TemplatePaymentOrderRepository templatePaymentOrderRepository,
            AppUserRepository userRepository,
            PaymentEvidenceService evidenceService,
            PaymentNotificationService paymentNotifications
    ) {
        this.packageRepository = packageRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.currentUserService = currentUserService;
        this.paymentProperties = paymentProperties;
        this.auditLogService = auditLogService;
        this.paymentPlanResolver = paymentPlanResolver;
        this.templatePaymentOrderRepository = templatePaymentOrderRepository;
        this.userRepository = userRepository;
        this.evidenceService = evidenceService;
        this.paymentNotifications = paymentNotifications;
    }

    public SubscriptionService(SubscriptionPackageRepository packages, SubscriptionRepository subscriptions,
            CurrentUserService users, PaymentProperties properties, AuditLogService audit,
            SubscriptionPaymentPlanResolver resolver, TemplatePaymentOrderRepository templates,
            AppUserRepository userRepository) {
        this(packages, subscriptions, users, properties, audit, resolver, templates, userRepository, null, null);
    }

    public SubscriptionService(SubscriptionPackageRepository packageRepository,
            SubscriptionRepository subscriptionRepository, CurrentUserService currentUserService,
            PaymentProperties paymentProperties, AuditLogService auditLogService,
            SubscriptionPaymentPlanResolver paymentPlanResolver, TemplatePaymentOrderRepository templatePaymentOrderRepository) {
        this(packageRepository, subscriptionRepository, currentUserService, paymentProperties,
                auditLogService, paymentPlanResolver, templatePaymentOrderRepository, null);
    }

    @Transactional(readOnly = true)
    public List<SubscriptionPackageResponse> listPackages() {
        return packageRepository.findByActiveTrueOrderBySortOrderAscPriceAsc().stream()
                .filter(plan -> "FREE".equals(plan.getCode()) || paymentPlanResolver.supports(plan.getCode())
                        || supportsHosted(plan))
                .map(this::publicPackageResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PublicPackageResponse> listPublicPackages() {
        return packageRepository.findByActiveTrueAndPublicVisibleTrueOrderBySortOrderAscPriceAsc().stream()
                .filter(plan -> plan.getStatus() == null || (!"INACTIVE".equalsIgnoreCase(plan.getStatus()) && !"DISABLED".equalsIgnoreCase(plan.getStatus())))
                .filter(plan -> plan.getCode() != null && !plan.getCode().toUpperCase(Locale.ROOT).startsWith("DEV_"))
                .map(this::toPublicPackageResponse)
                .toList();
    }

    private PublicPackageResponse toPublicPackageResponse(SubscriptionPackage plan) {
        BigDecimal price = plan.getPrice();
        String currency = plan.getCurrency();
        boolean purchasable = supportsHosted(plan);
        if (!purchasable && paymentPlanResolver.supports(plan.getCode())) {
            SubscriptionPaymentPlan paymentPlan = paymentPlanResolver.resolve(plan.getCode());
            purchasable = price != null && price.compareTo(paymentPlan.amount()) == 0 && paymentPlan.currency().equals(currency);
        }
        return PublicPackageResponse.builder()
                .id(plan.getId())
                .code(plan.getCode())
                .packageName(plan.getPackageName())
                .description(plan.getDescription())
                .price(price)
                .currency(currency)
                .billingInterval(plan.getBillingInterval())
                .durationDays(plan.getDurationDays())
                .maxInvitations(plan.getMaxInvitations())
                .maxGuests(plan.getMaxGuests())
                .maxGuestsPerInvitation(plan.getMaxGuestsPerInvitation())
                .maxTeamMembers(plan.getMaxTeamMembers())
                .premiumTemplatesEnabled(plan.isPremiumTemplatesEnabled())
                .qrInvitationsEnabled(plan.isQrInvitationsEnabled())
                .qrCheckInEnabled(plan.isQrCheckInEnabled())
                .seatingEnabled(plan.isSeatingEnabled())
                .advancedAnalyticsEnabled(plan.isAdvancedAnalyticsEnabled())
                .customBrandingEnabled(plan.isCustomBrandingEnabled())
                .teamMembersEnabled(plan.isTeamMembersEnabled())
                .aiAssistantEnabled(plan.isAiAssistantEnabled())
                .purchasable(purchasable)
                .eligibleFeatures(com.koupreng.backend.entitlement.application.EntitlementService.featuresForPackage(plan, purchasable)
                        .stream().map(Enum::name).collect(java.util.stream.Collectors.toSet()))
                .sortOrder(plan.getSortOrder())
                .build();
    }

    private SubscriptionPackageResponse publicPackageResponse(SubscriptionPackage plan) {
        return SubscriptionPackageResponse.from(plan);
    }

    private boolean supportsHosted(SubscriptionPackage plan) {
        return hostedCheckout != null && plan.getCode() != null
                && !"FREE".equalsIgnoreCase(plan.getCode()) && !plan.getCode().toUpperCase(Locale.ROOT).startsWith("DEV_")
                && hostedCheckout.supports(plan.getCurrency(), plan.getPrice());
    }

    private SubscriptionResponse subscriptionResponse(Subscription subscription, String message) {
        var response = SubscriptionResponse.from(subscription, message);
        response.setPackagePlan(SubscriptionPackageResponse.from(PackageSnapshot.resolve(subscription)));
        return response;
    }

    @Transactional(readOnly = true)
    public SubscriptionResponse current(Authentication authentication) {
        AppUser user = currentUserService.currentUser(authentication);
        return subscriptionRepository.findActiveForUser(user.getId(), Instant.now()).stream()
                .filter(subscription -> PackageSnapshot.eligible(subscription, Instant.now()))
                .findFirst()
                .map(subscription -> subscriptionResponse(subscription, "Current subscription is active."))
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public List<SubscriptionResponse> history(Authentication authentication) {
        AppUser user = currentUserService.currentUser(authentication);
        return subscriptionRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(subscription -> subscriptionResponse(subscription, statusMessage(subscription)))
                .toList();
    }

    @Transactional
    public SubscriptionResponse getOrder(Authentication authentication, String orderCode) {
        AppUser user = currentUserService.currentUser(authentication);
        Subscription subscription = subscriptionRepository.findForUpdateByOrderCode(normalizeOrderCode(orderCode))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Subscription payment order not found"));
        if (subscription.getUser() == null || !user.getId().equals(subscription.getUser().getId())) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Subscription payment order not found");
        }
        expireIfNeeded(subscription, Instant.now());
        return subscriptionResponse(subscription, statusMessage(subscription));
    }

    @Transactional(isolation = org.springframework.transaction.annotation.Isolation.READ_COMMITTED)
    public SubscriptionResponse purchase(Authentication authentication, SubscriptionPurchaseRequest request) {
        AppUser user = currentUserService.currentUser(authentication);
        SubscriptionPackage plan = packageRepository.findByIdAndActiveTrue(request.getPackageId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Package not found"));
        boolean isAdmin = user != null && user.getRole() == Role.ADMIN;
        if (!plan.isPublicVisible() && !isAdmin) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "SUBSCRIPTION_PACKAGE_NOT_AVAILABLE", "Package is not available for purchase");
        }
        boolean hosted = supportsHosted(plan);
        SubscriptionPaymentPlan paymentPlan = hosted ? null : paymentPlanResolver.resolve(plan.getCode());
        if (!hosted && (plan.getPrice() == null || plan.getPrice().compareTo(paymentPlan.amount()) != 0
                || !paymentPlan.currency().equals(plan.getCurrency()))) {
            throw new ApiException(HttpStatus.CONFLICT, "CHECKOUT_CONFIGURATION_MISMATCH", "The configured price must match the verified fixed bank link before checkout is available");
        }
        BigDecimal price = plan.getPrice();
        Instant now = Instant.now();

        Subscription subscription = baseSubscription(user, plan, price);
        subscription.setOrderCode(uniqueOrderCode());
        subscription.setPaymentStatus(PAYMENT_STATUS_PENDING);
        subscription.setStatus(STATUS_PENDING_PAYMENT);
        subscription.setActive(false);
        subscription.setProvider(hosted ? HostedAbaCheckout.PROVIDER : "ABA_PAYWAY_STATIC_TELEGRAM");
        subscription.setPaymentLink(hosted ? hostedCheckout.link() : paymentPlan.paymentUrl());
        subscription.setPaymentNote(hosted ? hostedCheckout.paymentNote(subscription.getOrderCode()) : subscription.getOrderCode());
        subscription.setPayerName(normalizePayerName(request.getPayerName()));
        subscription.setPayerAccountLast3(requireLast3(request.getPayerAccountLast3()));
        subscription.setPaymentExpiresAt(now.plusSeconds(paymentProperties.getOrderExpiryMinutes() * 60L));
        if (hosted) {
            hostedIntents.reserve(subscription.getOrderCode(), subscription.getPayerName(),
                    subscription.getPayerAccountLast3(), price, subscription.getCurrency(), now,
                    subscription.getPaymentExpiresAt());
        }
        Subscription saved = subscriptionRepository.save(subscription);
        if (milestones != null) {
            milestones.publish(saved, Type.PAYMENT_CREATED, "PENDING");
            milestones.publish(saved, Type.PAYMENT_PENDING, "PENDING");
        }
        if (paymentNotifications != null) paymentNotifications.subscriptionPending(saved);
        if (auditLogService != null) {
            auditLogService.logSystemEvent("SUBSCRIPTION_CREATED", "SUBSCRIPTION", saved.getId(), "Subscription payment order created for package: " + plan.getPackageName() + ", code: " + saved.getOrderCode(), Map.of("userId", user.getId(), "packageId", plan.getId()));
        }
        return subscriptionResponse(
                saved,
                "Subscription payment order created. Continue to ABA PayWay and wait for confirmation."
        );
    }

    private Subscription baseSubscription(AppUser user, SubscriptionPackage plan, BigDecimal price) {
        Subscription subscription = new Subscription();
        subscription.setUser(user);
        subscription.setSubscriptionPackage(plan);
        subscription.setBenefitsSnapshot(PackageSnapshot.capture(plan));
        subscription.setAmount(price);
        subscription.setCurrency(normalizeCurrency(plan.getCurrency()));
        return subscription;
    }

    private void deactivateActiveSubscriptions(Long userId, Instant now) {
        // Serialize fulfillment even when the user has no existing active row.
        if (userRepository != null) {
            userRepository.findForUpdateById(userId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Subscription user not found"));
        }
        List<Subscription> activeSubscriptions = subscriptionRepository.findActiveFlagForUserForUpdate(userId);
        for (Subscription subscription : activeSubscriptions) {
            subscription.setActive(false);
            subscription.setStatus(subscription.getEndDate() != null && !subscription.getEndDate().isAfter(now)
                    ? STATUS_EXPIRED : "REPLACED");
        }
        if (!activeSubscriptions.isEmpty()) {
            subscriptionRepository.flush();
        }
    }

    @Transactional
    public SubscriptionPaymentDetectionResponse detectTelegramPayment(TelegramDetectSubscriptionPaymentRequest request) {
        return reconcileTelegramPayment(request, false);
    }

    @Transactional
    public SubscriptionPaymentDetectionResponse reconcileDirectPayWayAlert(TelegramDetectSubscriptionPaymentRequest request) {
        return reconcileTelegramPayment(request, paymentProperties.isSubscriptionPayWayTelegramAutoSettleEnabled()
                && paymentProperties.getAdminSecret().length() >= 32
                && !subscriptionRepository.existsByProvider(HostedAbaCheckout.PROVIDER)
                && !templatePaymentOrderRepository.existsByProvider(HostedAbaCheckout.PROVIDER));
    }

    private SubscriptionPaymentDetectionResponse reconcileTelegramPayment(
            TelegramDetectSubscriptionPaymentRequest request, boolean autoSettle
    ) {
        Instant now = Instant.now();
        String transactionId = requireText(request.getPaywayTransactionId(), "PayWay transaction ID is required");
        BigDecimal detectedAmount = money(request.getDetectedAmount(), request.getDetectedCurrency());
        String currency = normalizeCurrency(request.getDetectedCurrency());
        String payerLast3 = blankToNull(request.getPayerAccountLast3());
        if (payerLast3 != null) payerLast3 = requireLast3(payerLast3);
        PaymentEvidence evidence = evidenceService == null ? null : evidenceService.record(
                transactionId, detectedAmount, currency, request.getTelegramChatId(), request.getTelegramMessageId(),
                request.getTelegramSenderId(), request.isTrustedMerchantAlert(), request.getMerchantMessageAt(),
                request.getPayerName(), payerLast3, request.getPaywayApprovalCode(), request.getRemark());
        if (evidence != null && evidence.isTrusted()) {
            PayWaySubscriptionAlert.parseEvidence(request.getRawMessage(), request.getMerchantMessageAt(), now)
                    .filter(alert -> alert.matchesReportedFields(request))
                    .ifPresent(alert -> evidenceService.enrichOriginal(evidence, request, alert));
        }
        if (evidence != null && !"RECEIVED".equals(evidence.getOutcome())) {
            return unmatchedDetectionResponse(request, detectedAmount, currency,
                    "PAID".equals(evidence.getOutcome()) ? SubscriptionPaymentDetectionStatus.ALREADY_PROCESSED
                            : SubscriptionPaymentDetectionStatus.REVIEW_REQUIRED,
                    "Merchant transaction is already recorded. Use authorized review for unresolved evidence.");
        }
        if (evidence != null) evidence.setTransactionDateText(request.getTransactionDateText());

        Subscription alreadyProcessed = subscriptionRepository.findForUpdateByPaywayTransactionId(transactionId)
                .orElse(null);
        if (alreadyProcessed != null) {
            return detectionResponse(
                    alreadyProcessed,
                    SubscriptionPaymentDetectionStatus.ALREADY_PROCESSED,
                    "Payment transaction was already processed."
            );
        }
        if (templatePaymentOrderRepository.existsByPaywayTransactionId(transactionId)) {
            auditDetection("SUBSCRIPTION_PAYMENT_DUPLICATE_TRANSACTION", null, request, detectedAmount, currency);
            return unmatchedDetectionResponse(
                    request,
                    detectedAmount,
                    currency,
                    SubscriptionPaymentDetectionStatus.ALREADY_PROCESSED,
                    "Payment transaction was already processed for another payment."
            );
        }

        if (payerLast3 == null) {
            if (evidence != null) evidence.setOutcome("REVIEW_REQUIRED");
            auditDetection("PAYMENT_EVIDENCE_UNCORRELATED", null, request, detectedAmount, currency);
            return unmatchedDetectionResponse(request, detectedAmount, currency,
                    SubscriptionPaymentDetectionStatus.REVIEW_REQUIRED,
                    "Bank evidence has been queued for official record review.");
        }

        if (autoSettle && evidence != null && evidence.isTrusted()) {
            var settled = settleMatchedPayWayAlert(request, evidence, now);
            if (settled != null) return settled;
        }
        List<Subscription> matches = subscriptionRepository.findPendingMatchesForUpdate(
                currency,
                detectedAmount,
                payerLast3,
                now
        );
        String orderReference = blankToNull(request.getDetectedOrderCode());
        String remark = blankToNull(request.getRemark());
        if (orderReference != null || remark != null) {
            matches = matches.stream()
                    .filter(order -> orderReference == null || order.getOrderCode().equalsIgnoreCase(orderReference))
                    .filter(order -> remark == null || order.getOrderCode().equalsIgnoreCase(remark))
                    .toList();
        }
        if (matches.isEmpty()) {
            if (evidence != null) evidence.setOutcome("UNMATCHED");
            auditDetection("SUBSCRIPTION_PAYMENT_UNMATCHED", null, request, detectedAmount, currency);
            return unmatchedDetectionResponse(
                    request,
                    detectedAmount,
                    currency,
                    SubscriptionPaymentDetectionStatus.UNMATCHED,
                    "No pending subscription matched this payment."
            );
        }
        if (matches.size() > 1) {
            if (evidence != null) evidence.setOutcome("REVIEW_REQUIRED");
            for (Subscription match : matches) {
                match.setStatus(STATUS_REVIEW_REQUIRED);
                applyTelegramEvidence(match, request, now);
            }
            subscriptionRepository.saveAll(matches);
            auditDetection(
                    "SUBSCRIPTION_PAYMENT_REVIEW_REQUIRED",
                    matches.getFirst().getId(),
                    request,
                    detectedAmount,
                    currency
            );
            return unmatchedDetectionResponse(
                    request,
                    detectedAmount,
                    currency,
                    SubscriptionPaymentDetectionStatus.REVIEW_REQUIRED,
                    "Multiple pending subscriptions matched. Manual review required."
            );
        }

        Subscription subscription = matches.getFirst();
        requirePendingMatch(subscription, detectedAmount, currency, payerLast3, now);
        boolean matchingName = request.getPayerName() != null && subscription.getPayerName() != null
                && normalizedName(request.getPayerName()).equals(normalizedName(subscription.getPayerName()));
        boolean hasReference = orderReference != null || remark != null;
        boolean competingTemplate = !hasReference
                && templatePaymentOrderRepository.hasCompetingPendingPayment(currency, detectedAmount, now);
        Instant alertAt = request.getMerchantMessageAt();
        boolean validWindow = alertAt != null && subscription.getCreatedAt() != null
                && !alertAt.isBefore(subscription.getCreatedAt().minusSeconds(60))
                && !alertAt.isAfter(now.plusSeconds(60)) && alertAt.isBefore(subscription.getPaymentExpiresAt());
        boolean trusted = evidence != null ? evidence.isTrusted() : request.isTrustedMerchantAlert();
        boolean matched = matchingName && trusted && validWindow && !competingTemplate;
        subscription.setStatus(STATUS_REVIEW_REQUIRED);
        applyTelegramEvidence(subscription, request, now);
        subscriptionRepository.save(subscription);
        if (evidence != null) {
            evidence.setOutcome(matched ? "MATCHED_UNVERIFIED" : "REVIEW_REQUIRED");
            if (matched) evidence.setOrderCode(subscription.getOrderCode());
        }
        if (paymentNotifications != null) paymentNotifications.subscriptionReview(subscription, matched);
        if (milestones != null) milestones.publish(subscription, Type.PAYMENT_REVIEW_REQUIRED, "REVIEW_REQUIRED");
        auditDetection("SUBSCRIPTION_PAYMENT_REVIEW_REQUIRED", subscription.getId(), request, detectedAmount, currency);
        return detectionResponse(subscription, SubscriptionPaymentDetectionStatus.REVIEW_REQUIRED,
                matched ? "Payment matched. Waiting for verification against the official bank record."
                        : "Merchant evidence requires manual review.");
    }

    private SubscriptionPaymentDetectionResponse settleMatchedPayWayAlert(
            TelegramDetectSubscriptionPaymentRequest request, PaymentEvidence evidence, Instant now
    ) {
        // The fixed checkout does not carry the Koupreng order code. Use the original ABA receipt fields.
        Instant postedAt = request.getMerchantMessageAt();
        var parsed = PayWaySubscriptionAlert.parse(request.getRawMessage(), postedAt, now);
        if (parsed.isEmpty() || parsed.get().reference() != null || blankToNull(request.getDetectedOrderCode()) != null
                || blankToNull(request.getRemark()) != null) return null;
        var alert = parsed.get();
        String payer = normalizedName(alert.payer());
        if (!normalizedName(paymentProperties.getAba().getExpectedMerchant()).equals(normalizedName(alert.merchant()))
                || !alert.transactionId().equals(evidence.getTransactionId())
                || !alert.approvalCode().equals(evidence.getApprovalCode())
                || !alert.currency().equals(evidence.getCurrency()) || alert.amount().compareTo(evidence.getAmount()) != 0
                || !alert.suffix().equals(evidence.getPayerLast3()) || evidence.getPayerName() == null
                || !payer.equals(normalizedName(evidence.getPayerName()))) return null;

        Instant minuteEnd = alert.bankMinute().plusSeconds(60);
        List<Subscription> candidates = subscriptionRepository.findPayWayCandidatesForUpdate(
                alert.currency(), alert.amount(), alert.suffix(), alert.bankMinute(), minuteEnd, postedAt)
                .stream().filter(candidate -> candidate.getPayerName() != null
                        && payer.equals(normalizedName(candidate.getPayerName()))).toList();
        if (candidates.size() != 1 || templatePaymentOrderRepository.hasCompetingPaymentAt(
                alert.currency(), alert.amount(), alert.bankMinute(), minuteEnd)) return null;

        Subscription selected = candidates.getFirst();
        // The bank reports only a minute. A checkout created inside that minute might follow the payment.
        if (selected.getCreatedAt().isAfter(alert.bankMinute())) return null;
        if (!STATUS_PENDING_PAYMENT.equals(selected.getStatus()) || !PAYMENT_STATUS_PENDING.equals(selected.getPaymentStatus())
                || !selected.getPaymentExpiresAt().isAfter(now) || !selected.getPaymentExpiresAt().isAfter(postedAt)) return null;

        evidenceService.claimTrustedPayWayAlert(evidence, selected.getOrderCode(), alert.amount(), alert.currency());
        applyTelegramEvidence(selected, request, now);
        selected.setPaywayTransactionId(evidence.getTransactionId());
        activatePaidSubscription(selected, alert.amount(), now, CONFIRM_SOURCE_PAYWAY_TELEGRAM, evidence.getVerifiedBy());
        auditDetection("SUBSCRIPTION_PAYMENT_CONFIRMED_PAYWAY_TELEGRAM", selected.getId(), request,
                alert.amount(), alert.currency());
        return detectionResponse(selected, SubscriptionPaymentDetectionStatus.PAID,
                "Subscription payment confirmed from the original PayWay alert.");
    }

    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.MANDATORY)
    public boolean settleHostedPayWay(String code, PayWaySubscriptionAlert alert, PaymentEvidence evidence, Instant now) {
        var order = subscriptionRepository.findForUpdateByOrderCode(code).orElse(null);
        if (order == null || !STATUS_PENDING_PAYMENT.equals(order.getStatus())
                || !PAYMENT_STATUS_PENDING.equals(order.getPaymentStatus())
                || !HostedPayWaySettlement.matches(alert, order.getProvider(), order.getPaymentNote(), order.getAmount(),
                    order.getCurrency(), order.getCreatedAt(), order.getPaymentExpiresAt(), now)
                || order.getPayerName() == null || !normalizedName(order.getPayerName()).equals(normalizedName(alert.payer()))
                || !alert.suffix().equals(order.getPayerAccountLast3())) {
            return false;
        }
        evidenceService.claimTrustedPayWayAlert(evidence, code, alert.amount(), alert.currency(), HostedAbaCheckout.MERCHANT);
        order.setPaywayTransactionId(evidence.getTransactionId());
        order.setPaywayApprovalCode(evidence.getApprovalCode());
        activatePaidSubscription(order, alert.amount(), now, CONFIRM_SOURCE_PAYWAY_TELEGRAM, evidence.getVerifiedBy());
        if (auditLogService != null) {
            auditLogService.logSystemEvent("HOSTED_PAYWAY_PAYMENT_CONFIRMED", "SUBSCRIPTION", order.getId(),
                    "Original ABA merchant payment matched to checkout", Map.of("orderCode", code));
        }
        return true;
    }

    private void requirePendingMatch(
            Subscription subscription,
            BigDecimal amount,
            String currency,
            String payerLast3,
            Instant now
    ) {
        boolean pending = PAYMENT_STATUS_PENDING.equalsIgnoreCase(subscription.getPaymentStatus())
                && STATUS_PENDING_PAYMENT.equalsIgnoreCase(subscription.getStatus());
        boolean unexpired = subscription.getPaymentExpiresAt() != null
                && subscription.getPaymentExpiresAt().isAfter(now);
        boolean exactAmount = money(subscription.getAmount(), subscription.getCurrency()).compareTo(amount) == 0;
        boolean exactCurrency = normalizeCurrency(subscription.getCurrency()).equals(currency);
        boolean exactSuffix = payerLast3.equals(subscription.getPayerAccountLast3());
        if (!pending || !unexpired || !exactAmount || !exactCurrency || !exactSuffix) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "SUBSCRIPTION_PAYMENT_MATCH_CHANGED",
                    "Pending subscription no longer matches this payment"
            );
        }
    }

    private void applyTelegramEvidence(
            Subscription subscription,
            TelegramDetectSubscriptionPaymentRequest request,
            Instant now
    ) {
        subscription.setPaywayApprovalCode(blankToNull(request.getPaywayApprovalCode()));
        subscription.setPaywayPayerName(blankToNull(request.getPayerName()));
        subscription.setPaymentDetectedAt(now);
        subscription.setPaymentRawSource("Normalized Telegram evidence; amount=" + request.getDetectedAmount()
                + " " + request.getDetectedCurrency() + "; payer=***" + request.getPayerAccountLast3()
                + "; transaction=" + request.getPaywayTransactionId());
        subscription.setPaymentEvidenceReference(evidenceReference(request));
        subscription.setPaymentRemark(blankToNull(request.getRemark()));
        subscription.setConfirmSource(CONFIRM_SOURCE_TELEGRAM_ADMIN);
        subscription.setConfirmedBy(requireText(request.getDetectedBy(), "Detected by is required"));
    }

    private String evidenceReference(TelegramDetectSubscriptionPaymentRequest request) {
        String chatId = blankToNull(request.getTelegramChatId());
        String messageId = blankToNull(request.getTelegramMessageId());
        if (chatId == null && messageId == null) {
            return "telegram";
        }
        return "telegram:" + (chatId == null ? "unknown" : chatId)
                + ":" + (messageId == null ? "unknown" : messageId);
    }

    private String normalizedName(String value) {
        return java.text.Normalizer.normalize(value, java.text.Normalizer.Form.NFKC)
                .strip().replaceAll("\\s+", " ").toUpperCase(Locale.ROOT);
    }

    private void auditDetection(
            String action,
            Long subscriptionId,
            TelegramDetectSubscriptionPaymentRequest request,
            BigDecimal amount,
            String currency
    ) {
        if (auditLogService == null) {
            return;
        }
        Map<String, Object> metadata = new java.util.LinkedHashMap<>(Map.of(
                "amount", amount, "currency", currency,
                "transactionId", requireText(request.getPaywayTransactionId(), "PayWay transaction ID is required")));
        if (blankToNull(request.getPayerAccountLast3()) != null) {
            metadata.put("payerAccountLast3", requireLast3(request.getPayerAccountLast3()));
        }
        auditLogService.logSystemEvent(
                action,
                "SUBSCRIPTION",
                subscriptionId,
                "Merchant payment evidence review",
                metadata
        );
    }

    private SubscriptionPaymentDetectionResponse unmatchedDetectionResponse(
            TelegramDetectSubscriptionPaymentRequest request,
            BigDecimal amount,
            String currency,
            SubscriptionPaymentDetectionStatus status,
            String message
    ) {
        return SubscriptionPaymentDetectionResponse.builder()
                .status(status)
                .message(message)
                .amount(amount)
                .currency(currency)
                .payerAccountLast3(blankToNull(request.getPayerAccountLast3()))
                .paywayTransactionId(request.getPaywayTransactionId())
                .paywayApprovalCode(request.getPaywayApprovalCode())
                .active(false)
                .build();
    }

    private SubscriptionPaymentDetectionResponse detectionResponse(
            Subscription subscription,
            SubscriptionPaymentDetectionStatus status,
            String message
    ) {
        return SubscriptionPaymentDetectionResponse.builder()
                .status(status)
                .message(message)
                .orderCode(subscription.getOrderCode())
                .packageCode(subscription.getSubscriptionPackage().getCode())
                .amount(subscription.getAmount())
                .currency(subscription.getCurrency())
                .payerAccountLast3(subscription.getPayerAccountLast3())
                .paywayTransactionId(subscription.getPaywayTransactionId())
                .paywayApprovalCode(subscription.getPaywayApprovalCode())
                .active(subscription.isActive())
                .build();
    }

    @Transactional
    public PaymentConfirmResponse confirmManualPayment(ConfirmPaymentRequest request) {
        String orderCode = normalizeOrderCode(request.orderCode());
        Subscription subscription = subscriptionRepository.findForUpdateByOrderCode(orderCode)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Subscription payment order not found"));

        if (PAYMENT_STATUS_PAID.equalsIgnoreCase(subscription.getPaymentStatus())) {
            return confirmationResponse(subscription, "Subscription payment is already confirmed.");
        }
        boolean pending = PAYMENT_STATUS_PENDING.equals(subscription.getPaymentStatus())
                && (STATUS_PENDING_PAYMENT.equals(subscription.getStatus())
                    || STATUS_REVIEW_REQUIRED.equals(subscription.getStatus()));
        boolean expired = STATUS_EXPIRED.equals(subscription.getPaymentStatus())
                && STATUS_EXPIRED.equals(subscription.getStatus()) && subscription.getOrderCode() != null;
        boolean hostedCancelled = "CANCELLED".equals(subscription.getPaymentStatus())
                && HostedAbaCheckout.PROVIDER.equals(subscription.getProvider());
        if (!pending && !expired && !hostedCancelled) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "SUBSCRIPTION_NOT_PENDING",
                    "Subscription is not pending payment"
            );
        }

        BigDecimal expectedAmount = money(subscription.getAmount(), subscription.getCurrency());
        BigDecimal paidAmount = money(request.amount(), subscription.getCurrency());
        if (expectedAmount.compareTo(paidAmount) != 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PAYMENT_AMOUNT_MISMATCH", "Amount mismatch");
        }

        Instant now = Instant.now();
        if (evidenceService != null) {
            PaymentEvidence evidence = evidenceService.claimReviewedBankRecord(request.paywayTransactionId(), orderCode,
                    paidAmount, subscription.getCurrency(), request.confirmedBy(), request.bankRecord(),
                    subscription.getProvider());
            subscription.setPaywayTransactionId(evidence.getTransactionId());
            subscription.setPaywayApprovalCode(evidence.getApprovalCode());
        }
        activatePaidSubscription(subscription, paidAmount, now, CONFIRM_SOURCE_MANUAL_ADMIN,
                requireText(request.confirmedBy(), "Confirmed by is required"));

        if (auditLogService != null) {
            auditLogService.logSystemEvent(
                    "SUBSCRIPTION_PAYMENT_CONFIRMED",
                    "SUBSCRIPTION",
                    subscription.getId(),
                    "Subscription payment confirmed manually",
                    Map.of(
                            "orderCode", subscription.getOrderCode(),
                            "confirmedBy", subscription.getConfirmedBy()
                    )
            );
        }
        return confirmationResponse(subscription, "Subscription payment confirmed and package activated.");
    }

    private void activatePaidSubscription(Subscription subscription, BigDecimal amount, Instant now,
                                          String source, String verifiedBy) {
        deactivateActiveSubscriptions(subscription.getUser().getId(), now);
        subscription.setPaidAmount(amount);
        subscription.setPaymentStatus(PAYMENT_STATUS_PAID);
        subscription.setPaidAt(now);
        subscription.setConfirmSource(source);
        subscription.setConfirmedBy(verifiedBy);
        subscription.setConfirmedAt(now);
        subscription.setStartDate(now);
        subscription.setEndDate(endDate(now, PackageSnapshot.resolve(subscription).getDurationDays()));
        subscription.setStatus(STATUS_ACTIVE);
        subscription.setActive(true);
        if (hostedIntents != null && HostedAbaCheckout.PROVIDER.equals(subscription.getProvider())) {
            hostedIntents.close(subscription.getOrderCode());
        }
        subscriptionRepository.save(subscription);
        if (milestones != null) {
            milestones.publish(subscription, Type.PAYMENT_COMPLETED, "PAID");
            milestones.publish(subscription, Type.SUBSCRIPTION_ACTIVATED, "PAID");
        }
        if (paymentNotifications != null) paymentNotifications.subscriptionConfirmed(subscription);
    }

    private Instant endDate(Instant start, Integer durationDays) {
        if (durationDays == null || durationDays <= 0) {
            return null;
        }
        return start.plusSeconds(durationDays.longValue() * 86_400L);
    }

    private String uniqueOrderCode() {
        String date = ORDER_DATE_FORMAT.format(Instant.now());
        for (int attempt = 0; attempt < 80; attempt++) {
            String candidate = "SUB" + date + (random.nextInt(9000) + 1000);
            if (!subscriptionRepository.existsByOrderCode(candidate)) {
                return candidate;
            }
        }
        throw new ApiException(HttpStatus.CONFLICT, "Could not generate subscription order code");
    }

    private String normalizeCurrency(String currency) {
        String normalized = currency == null || currency.isBlank()
                ? "USD"
                : currency.trim().toUpperCase(Locale.ROOT);
        if (!"USD".equals(normalized) && !"KHR".equals(normalized)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Currency mismatch");
        }
        return normalized;
    }

    private String normalizeOrderCode(String orderCode) {
        return requireText(orderCode, "Order code is required").toUpperCase(Locale.ROOT);
    }

    private String requireText(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, message);
        }
        return value.trim();
    }

    private String normalizePayerName(String payerName) {
        String normalized = requireText(payerName, "ABA account holder name is required")
                .replaceAll("\\s+", " ");
        if (normalized.length() > 120) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "ABA account holder name is too long");
        }
        return normalized;
    }

    private String requireLast3(String payerAccountLast3) {
        String normalized = requireText(payerAccountLast3, "Payer account suffix is required");
        if (!normalized.matches("^[0-9]{3}$")) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "PAYER_ACCOUNT_LAST3_INVALID",
                    "Payer account suffix must be exactly 3 numeric digits"
            );
        }
        return normalized;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private void expireIfNeeded(Subscription subscription, Instant now) {
        if (PAYMENT_STATUS_PENDING.equalsIgnoreCase(subscription.getPaymentStatus())
                && (STATUS_PENDING_PAYMENT.equalsIgnoreCase(subscription.getStatus())
                    || STATUS_REVIEW_REQUIRED.equalsIgnoreCase(subscription.getStatus()))
                && subscription.getPaymentExpiresAt() != null
                && !subscription.getPaymentExpiresAt().isAfter(now)) {
            subscription.setPaymentStatus(STATUS_EXPIRED);
            subscription.setStatus(STATUS_EXPIRED);
            subscription.setActive(false);
            subscriptionRepository.save(subscription);
            if (milestones != null && HostedAbaCheckout.PROVIDER.equals(subscription.getProvider())) {
                milestones.publish(subscription, Type.PAYMENT_EXPIRED, "EXPIRED");
            }
        }
    }

    private BigDecimal money(BigDecimal amount, String currency) {
        if (amount == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Payment amount is required");
        }
        int scale = "KHR".equals(normalizeCurrency(currency)) ? 0 : 2;
        try {
            return amount.setScale(scale, RoundingMode.UNNECESSARY);
        } catch (ArithmeticException exception) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Payment amount has invalid precision for its currency");
        }
    }

    private PaymentConfirmResponse confirmationResponse(Subscription subscription, String message) {
        return PaymentConfirmResponse.builder()
                .message(message)
                .orderCode(subscription.getOrderCode())
                .status(PaymentStatus.PAID)
                .build();
    }

    private String statusMessage(Subscription subscription) {
        return switch (subscription.getStatus() == null ? "" : subscription.getStatus()) {
            case STATUS_ACTIVE -> "Subscription is active.";
            case "REPLACED" -> "Subscription was replaced by a newer package.";
            case STATUS_PENDING_PAYMENT -> "Waiting for payment confirmation.";
            case STATUS_REVIEW_REQUIRED -> "Payment received but needs administrator review.";
            case STATUS_EXPIRED -> "Payment session expired. Please start again.";
            case "CANCELLED" -> "Koupreng checkout cancelled. Contact support if you already paid.";
            default -> "Subscription status: " + subscription.getStatus();
        };
    }

    @Transactional(readOnly = true)
    public List<SubscriptionPackageResponse> listAllPackages() {
        return packageRepository.findAll().stream()
                .map(SubscriptionPackageResponse::from)
                .toList();
    }

    @Transactional
    public SubscriptionPackageResponse createPackage(SubscriptionPackageRequest request) {
        SubscriptionPackage plan = new SubscriptionPackage();
        applyPackageRequest(plan, request);
        SubscriptionPackage saved = packageRepository.save(plan);
        if (auditLogService != null) {
            auditLogService.logSystemEvent("PACKAGE_CREATED", "PACKAGE", saved.getId(), "Package created: " + saved.getPackageName(), null);
        }
        return SubscriptionPackageResponse.from(saved);
    }

    @Transactional
    public SubscriptionPackageResponse updatePackage(Long id, SubscriptionPackageRequest request) {
        SubscriptionPackage plan = packageRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Package not found"));
        if (request.getRevision() != null && request.getRevision() != plan.getRevision()) {
            throw new ApiException(HttpStatus.CONFLICT, "PACKAGE_REVISION_CONFLICT", "This package changed. Reload before editing");
        }
        String before = PackageSnapshot.capture(plan);
        applyPackageRequest(plan, request);
        SubscriptionPackage saved = packageRepository.saveAndFlush(plan);
        if (auditLogService != null) {
            auditLogService.logSystemEvent("PACKAGE_UPDATED", "PACKAGE", saved.getId(), "Package updated: " + saved.getPackageName(), Map.of("previousBenefits", before, "newBenefits", PackageSnapshot.capture(saved), "policy", "NEW_ORDERS_ONLY"));
        }
        return SubscriptionPackageResponse.from(saved);
    }

    @Transactional
    public SubscriptionPackageResponse activatePackage(Long id) {
        SubscriptionPackage plan = packageRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Package not found"));
        plan.setActive(true);
        SubscriptionPackage saved = packageRepository.save(plan);
        if (auditLogService != null) {
            auditLogService.logSystemEvent("PACKAGE_ACTIVATED", "PACKAGE", saved.getId(), "Package activated: " + saved.getPackageName(), null);
        }
        return SubscriptionPackageResponse.from(saved);
    }

    @Transactional
    public SubscriptionPackageResponse deactivatePackage(Long id) {
        SubscriptionPackage plan = packageRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Package not found"));
        if ("FREE".equals(plan.getCode())) throw new ApiException(HttpStatus.BAD_REQUEST, "The system Free fallback cannot be deactivated");
        plan.setActive(false);
        SubscriptionPackage saved = packageRepository.save(plan);
        if (auditLogService != null) {
            auditLogService.logSystemEvent("PACKAGE_DEACTIVATED", "PACKAGE", saved.getId(), "Package deactivated: " + saved.getPackageName(), null);
        }
        return SubscriptionPackageResponse.from(saved);
    }

    private void applyPackageRequest(SubscriptionPackage plan, SubscriptionPackageRequest request) {
        if (request.getCode() == null || !request.getCode().matches("[A-Z][A-Z0-9_]{0,49}")
            || request.getPackageName() == null || request.getPackageName().isBlank()
            || request.getPrice() == null || request.getPrice().signum() < 0
            || request.getCurrency() == null || !Set.of("USD", "KHR").contains(request.getCurrency())
            || request.getBillingInterval() == null || !Set.of("ONCE", "MONTHLY", "YEARLY", "CUSTOM").contains(request.getBillingInterval())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid package name, code, price, currency or billing interval");
        }
        for (Integer limit : new Integer[]{request.getDurationDays(), request.getMaxInvitations(), request.getMaxGuests(), request.getMaxGuestsPerInvitation(), request.getMaxTeamMembers()}) {
            if (limit != null && limit < 0) throw new ApiException(HttpStatus.BAD_REQUEST, "Package limits must be nonnegative or unlimited");
        }
        if ("FREE".equals(plan.getCode()) && (!"FREE".equals(request.getCode()) || !request.isActive() || request.getPrice().signum() != 0)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The system Free fallback must remain active and zero-priced");
        }
        if (request.getFeaturesJson() != null) {
            try { if (!new com.fasterxml.jackson.databind.ObjectMapper().readTree(request.getFeaturesJson()).isObject()) throw new IllegalArgumentException(); }
            catch (Exception e) { throw new ApiException(HttpStatus.BAD_REQUEST, "Package features must be a JSON object"); }
        }
        plan.setPackageName(request.getPackageName());
        plan.setCode(request.getCode());
        plan.setDescription(request.getDescription());
        plan.setPrice(request.getPrice());
        plan.setCurrency(request.getCurrency());
        plan.setBillingInterval(request.getBillingInterval());
        plan.setDurationDays(request.getDurationDays());
        plan.setMaxInvitations(request.getMaxInvitations());
        plan.setMaxGuests(request.getMaxGuests());
        plan.setMaxGuestsPerInvitation(request.getMaxGuestsPerInvitation());
        plan.setMaxTeamMembers(request.getMaxTeamMembers());
        plan.setFeaturesJson(request.getFeaturesJson());
        plan.setPremiumTemplatesEnabled(request.isPremiumTemplatesEnabled());
        plan.setQrInvitationsEnabled(request.isQrInvitationsEnabled());
        plan.setQrCheckInEnabled(request.isQrCheckInEnabled());
        plan.setSeatingEnabled(request.isSeatingEnabled());
        plan.setAdvancedAnalyticsEnabled(request.isAdvancedAnalyticsEnabled());
        plan.setCustomBrandingEnabled(request.isCustomBrandingEnabled());
        plan.setTeamMembersEnabled(request.isTeamMembersEnabled());
        plan.setAiAssistantEnabled(request.isAiAssistantEnabled());
        plan.setActive(request.isActive());
        plan.setPublicVisible(request.isPublicVisible());
        plan.setSortOrder(request.getSortOrder() != null ? request.getSortOrder() : 0);
    }

    @Transactional
    public SubscriptionPackageResponse togglePublicVisibility(Long id) {
        SubscriptionPackage plan = packageRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Package not found"));
        plan.setPublicVisible(!plan.isPublicVisible());
        SubscriptionPackage saved = packageRepository.save(plan);
        if (auditLogService != null) {
            auditLogService.logSystemEvent("PACKAGE_VISIBILITY_TOGGLED", "PACKAGE", saved.getId(),
                    "Package public visibility toggled to: " + saved.isPublicVisible() + " for: " + saved.getPackageName(), null);
        }
        return SubscriptionPackageResponse.from(saved);
    }
}
