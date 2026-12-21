package com.koupreng.backend.payment.application;

import com.koupreng.backend.audit.application.AuditLogService;

import com.koupreng.backend.user.application.CurrentUserService;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.payment.infrastructure.config.PaymentProperties;
import com.koupreng.backend.payment.api.dto.ConfirmTemplatePaymentRequest;
import com.koupreng.backend.payment.api.dto.CreateTemplatePaymentRequest;
import com.koupreng.backend.payment.api.dto.CreateTemplatePaymentResponse;
import com.koupreng.backend.payment.api.dto.PayWayCallbackResponse;
import com.koupreng.backend.payment.api.dto.PaymentConfirmResponse;
import com.koupreng.backend.payment.api.dto.TemplateAccessCheckResponse;
import com.koupreng.backend.payment.api.dto.TemplatePaymentStatusResponse;
import com.koupreng.backend.payment.api.dto.TelegramDetectPaymentRequest;
import com.koupreng.backend.payment.api.dto.UserTemplateAccessResponse;
import com.koupreng.backend.payment.domain.TemplatePaymentOrder;
import com.koupreng.backend.payment.infrastructure.persistence.HostedPaymentIntents;
import com.koupreng.backend.payment.application.webhook.PaymentWebhookEvent.Type;
import com.koupreng.backend.payment.domain.UserTemplateAccess;
import com.koupreng.backend.user.domain.AppUser;
import com.koupreng.backend.user.domain.Role;
import com.koupreng.backend.payment.domain.PaymentStatus;
import com.koupreng.backend.template.infrastructure.persistence.InvitationTemplateRepository;
import com.koupreng.backend.payment.infrastructure.persistence.TemplatePaymentOrderRepository;
import com.koupreng.backend.payment.infrastructure.persistence.UserTemplateAccessRepository;
import com.koupreng.backend.payment.infrastructure.aba.AbaPayWayService;
import com.koupreng.backend.payment.infrastructure.aba.PayWayTransactionVerification;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Supplier;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class TemplatePaymentService {

    private static final ZoneId BUSINESS_ZONE = ZoneId.of("Asia/Phnom_Penh");
    private static final DateTimeFormatter ORDER_DATE_FORMAT = DateTimeFormatter.ofPattern("yyMMdd")
            .withZone(BUSINESS_ZONE);
    private static final DateTimeFormatter TRANSACTION_DATE_FORMAT = DateTimeFormatter.ofPattern("yyMMddHHmmss")
            .withZone(BUSINESS_ZONE);
    private static final Pattern ORDER_CODE_PATTERN = Pattern.compile("\\bEVT\\d{9,10}\\b", Pattern.CASE_INSENSITIVE);
    private static final String STATIC_ABA_PAYMENT_LINK = "https://pay.ababank.com/oRF8/vx2dp884";
    private static final List<TelegramAmountPattern> TELEGRAM_AMOUNT_PATTERNS = List.of(
            new TelegramAmountPattern(
                    Pattern.compile("\\b(USD|KHR)\\s*+([0-9]{1,18}(?:\\.[0-9]{1,2})?)(?!\\.[0-9])\\b", Pattern.CASE_INSENSITIVE),
                    2,
                    1,
                    null
            ),
            new TelegramAmountPattern(
                    Pattern.compile("(?<![\\w.])([0-9]{1,18}(?:\\.[0-9]{1,2})?)\\s*+(USD|KHR)(?!\\.[0-9])\\b", Pattern.CASE_INSENSITIVE),
                    1,
                    2,
                    null
            ),
            new TelegramAmountPattern(
                    Pattern.compile("\\$\\s*+([0-9]{1,18}(?:\\.[0-9]{1,2})?)(?!\\.[0-9])\\b"),
                    1,
                    0,
                    "USD"
            ),
            new TelegramAmountPattern(
                    Pattern.compile(
                            "\\b(?:Amount|Paid|Total|Received)(?:\\s*+[:=])?\\s*+(USD|KHR|US\\$|\\$)\\s*+([0-9]{1,18}(?:\\.[0-9]{1,2})?)(?!\\.[0-9])\\b",
                            Pattern.CASE_INSENSITIVE
                    ),
                    2,
                    1,
                    null
            ),
            new TelegramAmountPattern(
                    Pattern.compile(
                            "\\b(?:Amount|Paid|Total|Received)(?:\\s*+[:=])?\\s*+([0-9]{1,18}(?:\\.[0-9]{1,2})?)\\s*+(USD|KHR)(?!\\.[0-9])\\b",
                            Pattern.CASE_INSENSITIVE
                    ),
                    1,
                    2,
                    null
            )
    );
    private static final Collection<PaymentStatus> EXPIRABLE_STATUSES = List.of(
            PaymentStatus.PENDING,
            PaymentStatus.PAID_PENDING_REVIEW,
            PaymentStatus.QR_CREATED,
            PaymentStatus.CHECKOUT_CREATED
    );
    private static final Collection<PaymentStatus> ADMIN_LIST_STATUSES = List.of(
            PaymentStatus.PENDING,
            PaymentStatus.PAID_PENDING_REVIEW,
            PaymentStatus.QR_CREATED,
            PaymentStatus.CHECKOUT_CREATED,
            PaymentStatus.PAID,
            PaymentStatus.FAILED,
            PaymentStatus.CANCELLED,
            PaymentStatus.EXPIRED,
            PaymentStatus.REJECTED
    );
    private static final Logger log = LoggerFactory.getLogger(TemplatePaymentService.class);

    private final TemplatePaymentOrderRepository orderRepository;
    private final UserTemplateAccessRepository accessRepository;
    private final InvitationTemplateRepository templateRepository;
    private final CurrentUserService currentUserService;
    private final PaymentProperties paymentProperties;
    private final AbaPayWayService abaPayWayService;
    private final ObjectMapper objectMapper;
    private final AuditLogService auditLogService;
    private final TransactionTemplate transactionTemplate;
    private final PaymentEvidenceService evidenceService;
    private final com.koupreng.backend.notification.application.PaymentNotificationService paymentNotifications;
    private final SecureRandom random = new SecureRandom();

    @org.springframework.beans.factory.annotation.Autowired
    private com.koupreng.backend.entitlement.application.EntitlementService entitlementService;

    @org.springframework.beans.factory.annotation.Autowired
    private HostedAbaCheckout hostedCheckout;

    @org.springframework.beans.factory.annotation.Autowired
    private HostedPaymentIntents hostedIntents;

    @org.springframework.beans.factory.annotation.Autowired
    private PaymentMilestones milestones;

    @org.springframework.beans.factory.annotation.Autowired
    private com.koupreng.backend.user.infrastructure.persistence.AppUserRepository paymentUsers;

    @org.springframework.beans.factory.annotation.Autowired
    public TemplatePaymentService(
            TemplatePaymentOrderRepository orderRepository,
            UserTemplateAccessRepository accessRepository,
            InvitationTemplateRepository templateRepository,
            CurrentUserService currentUserService,
            PaymentProperties paymentProperties,
            AbaPayWayService abaPayWayService,
            ObjectMapper objectMapper,
            AuditLogService auditLogService,
            PlatformTransactionManager transactionManager,
            PaymentEvidenceService evidenceService,
            com.koupreng.backend.notification.application.PaymentNotificationService paymentNotifications
    ) {
        this.orderRepository = orderRepository;
        this.accessRepository = accessRepository;
        this.templateRepository = templateRepository;
        this.currentUserService = currentUserService;
        this.paymentProperties = paymentProperties;
        this.abaPayWayService = abaPayWayService;
        this.objectMapper = objectMapper;
        this.auditLogService = auditLogService;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
        this.evidenceService = evidenceService;
        this.paymentNotifications = paymentNotifications;
    }

    public TemplatePaymentService(TemplatePaymentOrderRepository orders, UserTemplateAccessRepository access,
            InvitationTemplateRepository templates, CurrentUserService users, PaymentProperties properties,
            AbaPayWayService aba, ObjectMapper mapper, AuditLogService audit, PlatformTransactionManager manager) {
        this(orders, access, templates, users, properties, aba, mapper, audit, manager, null, null);
    }

    public TemplatePaymentService(
            TemplatePaymentOrderRepository orderRepository,
            UserTemplateAccessRepository accessRepository,
            InvitationTemplateRepository templateRepository,
            CurrentUserService currentUserService,
            PaymentProperties paymentProperties,
            AbaPayWayService abaPayWayService,
            ObjectMapper objectMapper
    ) {
        this.orderRepository = orderRepository;
        this.accessRepository = accessRepository;
        this.templateRepository = templateRepository;
        this.currentUserService = currentUserService;
        this.paymentProperties = paymentProperties;
        this.abaPayWayService = abaPayWayService;
        this.objectMapper = objectMapper;
        this.auditLogService = null;
        this.transactionTemplate = null;
        this.evidenceService = null;
        this.paymentNotifications = null;
    }

    @Transactional
    public CreateTemplatePaymentResponse createPaywayQrCheckout(
            Authentication authentication,
            CreateTemplatePaymentRequest request
    ) {
        return createStaticPaymentOrder(authentication, request);
    }

    public CreateTemplatePaymentResponse createPaywayCheckout(
            Authentication authentication,
            CreateTemplatePaymentRequest request
    ) {
        return createPaywayQrCheckout(authentication, request);
    }

    @Transactional(isolation = org.springframework.transaction.annotation.Isolation.READ_COMMITTED)
    public CreateTemplatePaymentResponse createPayment(
            Authentication authentication,
            CreateTemplatePaymentRequest request
    ) {
        return createCheckout(authentication, request.getTemplateId(),
                requireText(request.getPackageName(), "Package name is required"), true, request,
                request.getPayerName(), request.getPayerAccountLast3());
    }

    @Transactional
    public CreateTemplatePaymentResponse createCatalogCheckout(Authentication authentication, long templateId,
            String payerName, String payerAccountLast3) {
        return createCheckout(authentication, templateId, "Template purchase", true, null, payerName, payerAccountLast3);
    }

    @Transactional
    public CreateTemplatePaymentResponse createStaticPaymentOrder(
            Authentication authentication,
            CreateTemplatePaymentRequest request
    ) {
        return createCheckout(authentication, request.getTemplateId(),
                requireText(request.getPackageName(), "Package name is required"), false, request, null, null);
    }

    private CreateTemplatePaymentResponse createCheckout(
            Authentication authentication, Long requestedTemplateId, String packageName,
            boolean allowHosted, CreateTemplatePaymentRequest legacyRequest, String payerName, String payerAccountLast3
    ) {
        AppUser user = currentUserService.currentUser(authentication);
        Long templateId = requirePositiveTemplateId(requestedTemplateId);
        var template = templateRepository.findById(templateId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Template not found"));
        boolean useHosted = allowHosted && hostedCheckout != null && hostedCheckout.enabled();
        var offer = TemplateCheckoutPolicy.offer(template, useHosted);
        if (!offer.eligible()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Template not found");
        }
        boolean hosted = HostedAbaCheckout.PROVIDER.equals(offer.policy());
        if (legacyRequest != null) {
            String currency = normalizeCurrency(legacyRequest.getCurrency());
            BigDecimal requestedAmount = money(legacyRequest.getAmount(), currency);
            if (hosted) {
                if (!offer.currency().equals(currency) || offer.amount().compareTo(requestedAmount) != 0) {
                    throw new ApiException(HttpStatus.CONFLICT, "CHECKOUT_PRICE_CHANGED", "Reload the current template price");
                }
            } else {
                requireStaticAbaAmount(currency, requestedAmount);
            }
            requireText(legacyRequest.getTemplateName(), "Template name is required");
        }

        if (accessRepository.existsByUserIdAndTemplateIdAndActiveTrue(user.getId(), templateId)) {
            throw new ApiException(HttpStatus.CONFLICT, "Template already unlocked");
        }
        if ((hosted || legacyRequest == null) && entitlementService != null && entitlementService.hasTemplateAccess(user, template)) {
            throw new ApiException(HttpStatus.CONFLICT, "Template is included in your current access");
        }

        TemplatePaymentOrder order = new TemplatePaymentOrder();
        String orderCode = uniqueOrderCode();
        String staticLink = paymentProperties.getAba().getStaticLink();
        if (staticLink == null || staticLink.isBlank()) {
            staticLink = STATIC_ABA_PAYMENT_LINK;
        }

        order.setOrderCode(orderCode);
        order.setTransactionId(uniqueTransactionId());
        order.setUser(user);
        order.setTemplateId(templateId);
        order.setTemplateName(template.getName());
        order.setPackageName(packageName);
        order.setAmount(offer.amount());
        order.setCurrency(offer.currency());
        order.setPaymentLink(hosted ? hostedCheckout.link() : staticLink);
        order.setCheckoutUrl(order.getPaymentLink());
        order.setPaymentNote(hosted ? hostedCheckout.paymentNote(orderCode) : orderCode);
        order.setProvider(hosted ? HostedAbaCheckout.PROVIDER : TemplatePaymentOrder.PROVIDER_ABA_PAYWAY_STATIC_TELEGRAM);
        order.setStatus(PaymentStatus.PENDING);
        Instant now = Instant.now();
        order.setExpiresAt(now.plusSeconds(paymentProperties.getOrderExpiryMinutes() * 60));
        if (hosted) {
            hostedIntents.reserve(orderCode, payerName, payerAccountLast3, order.getAmount(), order.getCurrency(),
                    now, order.getExpiresAt());
        }

        TemplatePaymentOrder saved = orderRepository.save(order);
        if (milestones != null) {
            milestones.publish(saved, Type.PAYMENT_CREATED, "PENDING");
            milestones.publish(saved, Type.PAYMENT_PENDING, "PENDING");
        }
        log.info("Created template payment order code={} amount={} provider={}",
                orderCode, order.getAmount(), order.getProvider());
        return CreateTemplatePaymentResponse.from(saved, hosted
                ? "Continue on the ABA merchant page. Koupreng verifies the bank record before unlocking the template."
                : "Static ABA payment order created. Copy the order code into the ABA note before paying.");
    }

    @Transactional(readOnly = true)
    public TemplatePaymentStatusResponse getOrderStatus(Authentication authentication, String orderCode) {
        AppUser user = currentUserService.currentUser(authentication);
        TemplatePaymentOrder order = requireOrder(orderCode);
        if (!isOwnerOrAdmin(order, user)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have access to this payment order");
        }
        return TemplatePaymentStatusResponse.from(markExpiredInMemory(order), statusMessage(order.getStatus()));
    }

    public PayWayCallbackResponse handlePaywayCallback(Map<String, Object> payload, String signatureHeader) {
        if (payload == null || payload.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid PayWay callback");
        }

        String transactionId = callbackText(payload, "tran_id", "transaction_id");
        if (transactionId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid PayWay callback");
        }

        boolean hasCallbackSignature = hasCallbackSignature(payload, signatureHeader);
        if (hasCallbackSignature && !abaPayWayService.verifyCallbackSignature(payload, signatureHeader)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Callback signature/hash verification failed");
        }

        PaymentStatus callbackStatus = mapCallbackStatus(payload.get("status"));
        if (callbackStatus != PaymentStatus.PAID) {
            return inCallbackTransaction(() -> recordNonPaidCallback(
                    transactionId,
                    payload,
                    hasCallbackSignature,
                    callbackStatus
            ));
        }

        // Confirm the order locally before making a provider request. The subsequent
        // remote verification deliberately happens without an open database transaction.
        TemplatePaymentOrder order = orderRepository.findByTransactionId(transactionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found"));
        requireOfficialCallbackOrder(order);
        PayWayTransactionVerification verification = abaPayWayService.checkTransaction(transactionId);
        return inCallbackTransaction(() -> completeVerifiedCallback(transactionId, payload, verification));
    }

    private PayWayCallbackResponse recordNonPaidCallback(
            String transactionId,
            Map<String, Object> payload,
            boolean hasCallbackSignature,
            PaymentStatus callbackStatus
    ) {
        TemplatePaymentOrder order = requireOrderForUpdateByTransactionId(transactionId);
        requireOfficialCallbackOrder(order);
        order.setCallbackRawJson(toJson(payload));
        order.setPaywayStatus(callbackText(payload, "status"));
        if (EXPIRABLE_STATUSES.contains(order.getStatus()) && hasCallbackSignature
                && callbackStatus != PaymentStatus.QR_CREATED
                && callbackStatus != PaymentStatus.CHECKOUT_CREATED) {
            order.setStatus(callbackStatus);
        }
        orderRepository.save(order);
        return PayWayCallbackResponse.builder()
                .message(hasCallbackSignature
                        ? "Payment callback received"
                        : "Payment callback received. Waiting for PayWay verification.")
                .orderCode(order.getOrderCode())
                .status(order.getStatus())
                .build();
    }

    private PayWayCallbackResponse completeVerifiedCallback(
            String transactionId,
            Map<String, Object> payload,
            PayWayTransactionVerification verification
    ) {
        TemplatePaymentOrder order = requireOrderForUpdateByTransactionId(transactionId);
        order.setCallbackRawJson(toJson(payload));
        order.setPaywayResponseJson(verification.rawResponseJson());
        order.setPaywayStatus(verification.paywayStatus());
        order.setPaywayTransactionId(verification.paywayTransactionId());

        if (order.getStatus() == PaymentStatus.PAID) {
            return PayWayCallbackResponse.builder()
                    .message("Payment verified. Template unlocked.")
                    .orderCode(order.getOrderCode())
                    .status(order.getStatus())
                    .build();
        }

        if (!verification.approved()) {
            if (EXPIRABLE_STATUSES.contains(order.getStatus())) {
                if (isExpired(order)) {
                    order.setStatus(PaymentStatus.EXPIRED);
                } else if (verification.mappedStatus() != null && verification.mappedStatus() != PaymentStatus.PAID) {
                    order.setStatus(verification.mappedStatus());
                }
            }
            orderRepository.save(order);
            return PayWayCallbackResponse.builder()
                    .message("Payment not approved by PayWay verification")
                    .orderCode(order.getOrderCode())
                    .status(order.getStatus())
                    .build();
        }

        markPaidAfterVerification(order, verification);
        return PayWayCallbackResponse.builder()
                .message("Payment verified. Template unlocked.")
                .orderCode(order.getOrderCode())
                .status(order.getStatus())
                .build();
    }

    private <T> T inCallbackTransaction(Supplier<T> callback) {
        if (transactionTemplate == null) {
            return callback.get();
        }
        return transactionTemplate.execute(status -> callback.get());
    }

    public void markPaidAfterVerification(
            TemplatePaymentOrder order,
            PayWayTransactionVerification verification
    ) {
        requireOfficialCallbackOrder(order);
        if (!verification.approved() || verification.mappedStatus() != PaymentStatus.PAID) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Payment verification is not approved");
        }
        if (!EXPIRABLE_STATUSES.contains(order.getStatus()) || isExpired(order)) {
            throw new ApiException(HttpStatus.CONFLICT, "Payment order is no longer payable");
        }
        if (verification.paidAmount() == null) {
            order.setStatus(PaymentStatus.REJECTED);
            orderRepository.save(order);
            throw new ApiException(HttpStatus.BAD_GATEWAY, "ABA PayWay verification failed");
        }
        BigDecimal verifiedAmount = money(verification.paidAmount(), order.getCurrency());
        if (order.getAmount().compareTo(verifiedAmount) != 0) {
            order.setStatus(PaymentStatus.REJECTED);
            orderRepository.save(order);
            throw new ApiException(HttpStatus.BAD_REQUEST, "Amount mismatch");
        }
        if (verification.currency() == null
                || !normalizeCurrency(order.getCurrency()).equals(normalizeCurrency(verification.currency()))) {
            order.setStatus(PaymentStatus.REJECTED);
            orderRepository.save(order);
            throw new ApiException(HttpStatus.BAD_REQUEST, "Currency mismatch");
        }

        if (evidenceService != null) {
            evidenceService.claimVerifiedProviderTransaction(verification.paywayTransactionId(), order.getOrderCode(),
                    verifiedAmount, order.getCurrency());
        }
        markOrderPaid(
                order,
                verifiedAmount,
                TemplatePaymentOrder.CONFIRM_SOURCE_PAYWAY_CALLBACK,
                "aba-payway"
        );
    }

    private void requireOfficialCallbackOrder(TemplatePaymentOrder order) {
        if (HostedAbaCheckout.PROVIDER.equals(order.getProvider())) {
            throw new ApiException(HttpStatus.CONFLICT, "Hosted ABA orders require official bank record review");
        }
    }

    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.MANDATORY)
    public boolean settleHostedPayWay(String code,
            com.koupreng.backend.subscription.application.PayWaySubscriptionAlert alert,
            com.koupreng.backend.payment.domain.PaymentEvidence evidence, Instant now) {
        var order = orderRepository.findForUpdateByOrderCode(code).orElse(null);
        if (order == null || order.getStatus() != PaymentStatus.PENDING
                || !HostedPayWaySettlement.matches(alert, order.getProvider(), order.getPaymentNote(), order.getAmount(),
                    order.getCurrency(), order.getCreatedAt(), order.getExpiresAt(), now)) {
            return false;
        }
        evidenceService.claimTrustedPayWayAlert(evidence, code, alert.amount(), alert.currency(), HostedAbaCheckout.MERCHANT);
        order.setPaywayTransactionId(evidence.getTransactionId());
        order.setPaywayApprovalCode(evidence.getApprovalCode());
        markOrderPaid(order, alert.amount(), TemplatePaymentOrder.CONFIRM_SOURCE_TELEGRAM_ABA_ALERT, evidence.getVerifiedBy());
        return true;
    }

    @Transactional
    public PaymentConfirmResponse detectPaymentFromTelegram(TelegramDetectPaymentRequest request) {
        String rawMessage = requireText(request.getRawMessage(), "Raw Telegram message is required");
        String orderCode = detectOrderCode(rawMessage);
        String botDetectedOrderCode = blankToNull(request.getDetectedOrderCode());
        if (orderCode == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Order code not found in Telegram message");
        }
        if (botDetectedOrderCode == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Detected order code is required");
        }
        if (!orderCode.equalsIgnoreCase(botDetectedOrderCode)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Order code mismatch");
        }

        TelegramAmount detectedPayment = resolveTelegramAmount(rawMessage, request);
        String detectedCurrency = normalizeCurrency(detectedPayment.currency());
        BigDecimal paidAmount = money(detectedPayment.amount(), detectedCurrency);

        com.koupreng.backend.payment.domain.PaymentEvidence evidence = evidenceService == null ? null
                : evidenceService.record(request.getPaywayTransactionId(), paidAmount, detectedCurrency,
                        request.getTelegramChatId(), request.getTelegramMessageId(), request.getTelegramSenderId(),
                        request.isTrustedMerchantAlert(), request.getMerchantMessageAt(), request.getPayerName(),
                        request.getPayerAccountLast3(), request.getPaywayApprovalCode(), request.getRemark());
        if (evidence != null && !"RECEIVED".equals(evidence.getOutcome())) {
            return PaymentConfirmResponse.builder().orderCode(orderCode)
                    .status(PaymentStatus.PAID_PENDING_REVIEW)
                    .message("Merchant transaction already recorded; check order status or request authorized review.").build();
        }
        if (evidence != null) evidence.setTransactionDateText(request.getTransactionDateText());

        TemplatePaymentOrder order = requireOrderForUpdate(orderCode);

        if (HostedAbaCheckout.PROVIDER.equals(order.getProvider())) {
            if (evidence != null) evidence.setOutcome("REVIEW_REQUIRED");
            return PaymentConfirmResponse.builder().orderCode(orderCode).status(order.getStatus())
                    .message("Merchant evidence requires an official bank record match.").build();
        }
        requireStaticAbaAmount(detectedCurrency, paidAmount);

        if (order.getStatus() == PaymentStatus.PAID) {
            throw new ApiException(HttpStatus.CONFLICT, "Order is already paid");
        }

        if (isExpired(order)) {
            if (evidence != null) evidence.setOutcome("UNMATCHED");
            order.setStatus(PaymentStatus.EXPIRED);
            orderRepository.save(order);
            return PaymentConfirmResponse.builder()
                    .message("Payment order expired")
                    .orderCode(order.getOrderCode())
                    .status(order.getStatus())
                    .build();
        }

        if (order.getStatus() != PaymentStatus.PENDING
                && order.getStatus() != PaymentStatus.PAID_PENDING_REVIEW) {
            throw new ApiException(HttpStatus.CONFLICT, "Order is not pending payment");
        }

        if (!normalizeCurrency(order.getCurrency()).equals(detectedCurrency)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Currency mismatch");
        }

        requireStaticAbaAmount(order.getCurrency(), order.getAmount());
        if (order.getAmount().compareTo(paidAmount) != 0) {
            order.setStatus(PaymentStatus.REJECTED);
            orderRepository.save(order);
            throw new ApiException(HttpStatus.BAD_REQUEST, "Amount mismatch");
        }

        applyTelegramMetadata(order, request, paidAmount);

        boolean trusted = evidence != null ? evidence.isTrusted() : request.isTrustedMerchantAlert();
        Instant alertAt = request.getMerchantMessageAt();
        boolean validWindow = alertAt != null && order.getCreatedAt() != null
                && !alertAt.isBefore(order.getCreatedAt().minusSeconds(60))
                && !alertAt.isAfter(Instant.now().plusSeconds(60)) && alertAt.isBefore(order.getExpiresAt());
        boolean validReference = request.getRemark() == null || request.getRemark().isBlank()
                || orderCode.equalsIgnoreCase(request.getRemark().trim());
        boolean matched = trusted && validWindow && validReference;
        if (evidence != null) {
            evidence.setOutcome(matched ? "MATCHED_UNVERIFIED" : "REVIEW_REQUIRED");
            if (matched) evidence.setOrderCode(orderCode);
        }
        order.setStatus(PaymentStatus.PAID_PENDING_REVIEW);
        orderRepository.save(order);
        if (milestones != null) milestones.publish(order, Type.PAYMENT_REVIEW_REQUIRED, "REVIEW_REQUIRED");
        return PaymentConfirmResponse.builder()
                .message("Telegram payment detected. Waiting for verification against the official bank record.")
                .orderCode(order.getOrderCode())
                .status(order.getStatus())
                .build();
    }

    @Transactional
    public PaymentConfirmResponse confirmManualPayment(ConfirmTemplatePaymentRequest request) {
        TemplatePaymentOrder order = requireOrderForUpdate(request.getOrderCode());
        BigDecimal paidAmount = money(request.getAmount(), order.getCurrency());

        if (order.getStatus() == PaymentStatus.PAID) {
            return PaymentConfirmResponse.builder()
                    .message("Order is already paid")
                    .orderCode(order.getOrderCode())
                    .status(order.getStatus())
                    .build();
        }

        if (isExpired(order) && request.getBankRecord() == null) {
            order.setStatus(PaymentStatus.EXPIRED);
            orderRepository.save(order);
            return PaymentConfirmResponse.builder()
                    .message("Payment order expired")
                    .orderCode(order.getOrderCode())
                    .status(order.getStatus())
                    .build();
        }

        if (!EXPIRABLE_STATUSES.contains(order.getStatus())
                && !(request.getBankRecord() != null && (order.getStatus() == PaymentStatus.EXPIRED
                    || (order.getStatus() == PaymentStatus.CANCELLED && HostedAbaCheckout.PROVIDER.equals(order.getProvider()))))) {
            throw new ApiException(HttpStatus.CONFLICT, "Payment order is no longer payable");
        }

        if (order.getAmount().compareTo(paidAmount) != 0) {
            order.setStatus(PaymentStatus.REJECTED);
            orderRepository.save(order);
            throw new ApiException(HttpStatus.BAD_REQUEST, "Amount mismatch");
        }

        if (evidenceService != null) {
            var evidence = evidenceService.claimReviewedBankRecord(request.getPaywayTransactionId(),
                    order.getOrderCode(), paidAmount, order.getCurrency(), request.getConfirmedBy(), request.getBankRecord(),
                    order.getProvider());
            order.setPaywayTransactionId(evidence.getTransactionId());
            order.setPaywayApprovalCode(evidence.getApprovalCode());
        }
        markOrderPaid(
                order,
                paidAmount,
                TemplatePaymentOrder.CONFIRM_SOURCE_MANUAL_ADMIN,
                requireText(request.getConfirmedBy(), "Confirmed by is required")
        );
        return PaymentConfirmResponse.builder()
                .message("Payment confirmed manually. Template unlocked.")
                .orderCode(order.getOrderCode())
                .status(order.getStatus())
                .build();
    }

    @Transactional
    public PaymentConfirmResponse claimOrderByUser(Authentication authentication, String orderCode, String reference) {
        AppUser user = currentUserService.currentUser(authentication);
        TemplatePaymentOrder order = requireOrderForUpdate(orderCode);
        if (!isOwnerOrAdmin(order, user)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have access to this payment order");
        }

        if (order.getStatus() == PaymentStatus.PAID) {
            return PaymentConfirmResponse.builder()
                    .message("Order is already paid")
                    .orderCode(order.getOrderCode())
                    .status(order.getStatus())
                    .build();
        }

        if (!EXPIRABLE_STATUSES.contains(order.getStatus())) {
            return PaymentConfirmResponse.builder()
                    .message("Payment order is no longer payable")
                    .orderCode(order.getOrderCode())
                    .status(order.getStatus())
                    .build();
        }

        if (isExpired(order)) {
            order.setStatus(PaymentStatus.EXPIRED);
            orderRepository.save(order);
            return PaymentConfirmResponse.builder()
                    .message("Payment order expired")
                    .orderCode(order.getOrderCode())
                    .status(order.getStatus())
                    .build();
        }

        // A buyer reference is a request for reconciliation, never evidence of payment.
        if (paymentNotifications != null) paymentNotifications.templateReview(order);
        if (order.getStatus() != PaymentStatus.PAID_PENDING_REVIEW) {
            order.setStatus(PaymentStatus.PAID_PENDING_REVIEW);
            orderRepository.save(order);
            if (auditLogService != null) {
                auditLogService.logSystemEvent(
                        "PAYMENT_REVIEW_REQUESTED", "PAYMENT", order.getId(),
                        "Buyer requested payment review",
                        Map.of("orderCode", order.getOrderCode(), "requesterUserId", user.getId(),
                                "unverifiedReference", reference == null ? "" : reference.trim())
                );
            }
        }

        return PaymentConfirmResponse.builder()
                .message("Payment review requested. Waiting for trusted confirmation.")
                .orderCode(order.getOrderCode())
                .status(order.getStatus())
                .build();
    }

    @Transactional(readOnly = true)
    public List<UserTemplateAccessResponse> getPaidTemplates(Authentication authentication) {
        AppUser user = currentUserService.currentUser(authentication);
        return accessRepository.findByUserIdAndActiveTrue(user.getId()).stream()
                .map(UserTemplateAccessResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public TemplateAccessCheckResponse hasTemplateAccess(Authentication authentication, Long templateId) {
        AppUser user = currentUserService.currentUser(authentication);
        Long validTemplateId = requirePositiveTemplateId(templateId);
        boolean hasAccess = accessRepository.existsByUserIdAndTemplateIdAndActiveTrue(user.getId(), validTemplateId);
        if (entitlementService != null) {
            var template = templateRepository.findById(validTemplateId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Template not found"));
            hasAccess = entitlementService.hasTemplateAccess(user, template);
        }
        return TemplateAccessCheckResponse.builder()
                .templateId(validTemplateId)
                .hasAccess(hasAccess)
                .build();
    }

    @Transactional
    public void expireOldOrdersIfNeeded() {
        List<TemplatePaymentOrder> expired = orderRepository.findByStatusInAndExpiresAtBefore(
                EXPIRABLE_STATUSES,
                Instant.now()
        );
        for (TemplatePaymentOrder order : expired) {
            order.setStatus(PaymentStatus.EXPIRED);
        }
        orderRepository.saveAll(expired);
    }

    @Transactional(readOnly = true)
    public List<TemplatePaymentStatusResponse> listOrdersForAdmin() {
        return orderRepository.findByStatusInOrderByCreatedAtDesc(ADMIN_LIST_STATUSES).stream()
                .map(order -> TemplatePaymentStatusResponse.from(order, statusMessage(order.getStatus())))
                .toList();
    }

    private boolean unlockTemplate(TemplatePaymentOrder order) {
        Long userId = order.getUser().getId();
        if (paymentUsers != null) {
            paymentUsers.findForUpdateById(userId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Payment user not found"));
        }
        if (accessRepository.existsByUserIdAndTemplateIdAndActiveTrue(userId, order.getTemplateId())) {
            return false;
        }

        UserTemplateAccess access = new UserTemplateAccess();
        access.setUser(order.getUser());
        access.setTemplateId(order.getTemplateId());
        access.setOrder(order);
        access.setAccessType(UserTemplateAccess.ACCESS_TYPE_PURCHASED);
        access.setActive(true);
        accessRepository.save(access);
        return true;
    }

    private void markOrderPaid(
            TemplatePaymentOrder order,
            BigDecimal paidAmount,
            String confirmSource,
            String confirmedBy
    ) {
        Instant now = Instant.now();
        order.setStatus(PaymentStatus.PAID);
        if (hostedIntents != null && HostedAbaCheckout.PROVIDER.equals(order.getProvider())) {
            hostedIntents.close(order.getOrderCode());
        }
        order.setPaidAmount(paidAmount);
        order.setConfirmSource(confirmSource);
        order.setConfirmedBy(confirmedBy);
        order.setConfirmedAt(now);
        order.setPaidAt(now);
        orderRepository.save(order);
        boolean granted = unlockTemplate(order);
        if (milestones != null) {
            milestones.publish(order, Type.PAYMENT_COMPLETED, "PAID");
            if (granted) milestones.publish(order, Type.TEMPLATE_ACCESS_GRANTED, "PAID");
        }
        if (paymentNotifications != null && HostedAbaCheckout.PROVIDER.equals(order.getProvider())) {
            paymentNotifications.templateConfirmed(order);
        }
        if (auditLogService != null) {
            auditLogService.logSystemEvent(
                    "PAYMENT_CONFIRMED",
                    "PAYMENT",
                    order.getId(),
                    "Payment confirmed via " + confirmSource + " by " + confirmedBy + " for amount: " + paidAmount + " " + order.getCurrency(),
                    Map.of("orderCode", order.getOrderCode(), "confirmSource", confirmSource, "confirmedBy", confirmedBy)
            );
        }
    }

    private void applyTelegramMetadata(
            TemplatePaymentOrder order,
            TelegramDetectPaymentRequest request,
            BigDecimal detectedAmount
    ) {
        order.setRawTelegramMessage("Normalized Telegram evidence; amount=" + detectedAmount
                + " " + request.getDetectedCurrency() + "; transaction=" + request.getPaywayTransactionId());
        order.setTelegramChatId(blankToNull(request.getTelegramChatId()));
        order.setTelegramMessageId(blankToNull(request.getTelegramMessageId()));
        order.setTelegramSenderUsername(blankToNull(request.getTelegramSenderUsername()));
        order.setTelegramSenderId(blankToNull(request.getTelegramSenderId()));
        order.setPaywayApprovalCode(blankToNull(request.getPaywayApprovalCode()));
        order.setPaywayStatus(paywayStatusFromTelegram(request));
    }

    private String paywayStatusFromTelegram(TelegramDetectPaymentRequest request) {
        String approvalCode = blankToNull(request.getPaywayApprovalCode());
        if (approvalCode == null) {
            return "TELEGRAM_ABA_ALERT";
        }
        return "TELEGRAM_ABA_ALERT_APV_" + approvalCode;
    }

    private String detectOrderCode(String rawMessage) {
        Matcher matcher = ORDER_CODE_PATTERN.matcher(rawMessage);
        return matcher.find() ? matcher.group().toUpperCase(Locale.ROOT) : null;
    }

    private TelegramAmount resolveTelegramAmount(String rawMessage, TelegramDetectPaymentRequest request) {
        TelegramAmount rawDetectedAmount = detectAmount(rawMessage);
        if (rawDetectedAmount == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Amount not found in Telegram message");
        }
        if (request.getDetectedAmount() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Detected amount is required");
        }

        String rawCurrency = normalizeCurrency(rawDetectedAmount.currency());
        String requestCurrency = normalizeCurrency(request.getDetectedCurrency());
        if (!rawCurrency.equals(requestCurrency)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Currency mismatch");
        }

        BigDecimal normalizedRawAmount = money(rawDetectedAmount.amount(), rawCurrency);
        BigDecimal requestDetectedAmount = money(request.getDetectedAmount(), requestCurrency);
        if (requestDetectedAmount.compareTo(normalizedRawAmount) != 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Amount mismatch");
        }
        return new TelegramAmount(normalizedRawAmount, rawCurrency);
    }

    private TelegramAmount detectAmount(String rawMessage) {
        for (TelegramAmountPattern amountPattern : TELEGRAM_AMOUNT_PATTERNS) {
            Matcher matcher = amountPattern.pattern().matcher(rawMessage);
            if (matcher.find()) {
                try {
                    String currency = amountPattern.fixedCurrency() != null
                            ? amountPattern.fixedCurrency()
                            : matcher.group(amountPattern.currencyGroup());
                    return new TelegramAmount(
                            new BigDecimal(matcher.group(amountPattern.amountGroup())),
                            normalizeCurrency(currency)
                    );
                } catch (NumberFormatException exception) {
                    return null;
                }
            }
        }
        return null;
    }

    private boolean isExpired(TemplatePaymentOrder order) {
        return order.getExpiresAt() != null && Instant.now().isAfter(order.getExpiresAt());
    }

    private TemplatePaymentOrder markExpiredInMemory(TemplatePaymentOrder order) {
        if (EXPIRABLE_STATUSES.contains(order.getStatus())
                && order.getExpiresAt() != null
                && Instant.now().isAfter(order.getExpiresAt())) {
            order.setStatus(PaymentStatus.EXPIRED);
        }
        return order;
    }

    private TemplatePaymentOrder requireOrder(String orderCode) {
        String normalized = requireText(orderCode, "Order code is required").toUpperCase(Locale.ROOT);
        return orderRepository.findByOrderCode(normalized)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found"));
    }

    private TemplatePaymentOrder requireOrderForUpdate(String orderCode) {
        String normalized = requireText(orderCode, "Order code is required").toUpperCase(Locale.ROOT);
        return orderRepository.findForUpdateByOrderCode(normalized)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found"));
    }

    private TemplatePaymentOrder requireOrderForUpdateByTransactionId(String transactionId) {
        return orderRepository.findForUpdateByTransactionId(transactionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found"));
    }

    private boolean isOwnerOrAdmin(TemplatePaymentOrder order, AppUser user) {
        return user.getRole() == Role.ADMIN
                || (order.getUser() != null && order.getUser().getId().equals(user.getId()));
    }

    private String uniqueOrderCode() {
        String date = ORDER_DATE_FORMAT.format(Instant.now());
        for (int attempt = 0; attempt < 80; attempt++) {
            int randomSuffix = attempt < 40 ? random.nextInt(900) + 100 : random.nextInt(9000) + 1000;
            String candidate = "EVT" + date + randomSuffix;
            if (!orderRepository.existsByOrderCode(candidate)) {
                return candidate;
            }
        }
        throw new ApiException(HttpStatus.CONFLICT, "Could not generate unique order code");
    }

    private String uniqueTransactionId() {
        String date = TRANSACTION_DATE_FORMAT.format(Instant.now());
        for (int attempt = 0; attempt < 80; attempt++) {
            String candidate = "PW" + date + (random.nextInt(90) + 10);
            if (!orderRepository.existsByTransactionId(candidate)) {
                return candidate;
            }
        }
        throw new ApiException(HttpStatus.CONFLICT, "Could not generate unique transaction ID");
    }

    private Long requirePositiveTemplateId(Long templateId) {
        if (templateId == null || templateId <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Template ID is required");
        }
        return templateId;
    }

    private String normalizeCurrency(String currency) {
        String normalized = currency == null || currency.isBlank()
                ? "USD"
                : currency.trim().toUpperCase(Locale.ROOT);
        if ("$".equals(normalized) || "US$".equals(normalized)) {
            normalized = "USD";
        }
        if (!"USD".equals(normalized) && !"KHR".equals(normalized)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Currency mismatch");
        }
        return normalized;
    }

    private BigDecimal money(BigDecimal amount, String currency) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid amount");
        }
        try {
            if ("KHR".equalsIgnoreCase(currency)) {
                return amount.setScale(0, RoundingMode.UNNECESSARY);
            }
            return amount.setScale(2, RoundingMode.UNNECESSARY);
        } catch (ArithmeticException exception) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Amount must have at most two decimal places");
        }
    }

    private void requireStaticAbaAmount(String currency, BigDecimal amount) {
        String normalizedCurrency = normalizeCurrency(currency);
        if (!TemplateCheckoutPolicy.CURRENCY.equals(normalizedCurrency)
                || amount == null
                || TemplateCheckoutPolicy.AMOUNT.compareTo(amount) != 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Static ABA payment amount must be USD 0.01");
        }
    }

    private String requireText(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, message);
        }
        return value.trim();
    }

    private String blankToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private PaymentStatus mapCallbackStatus(Object value) {
        String status = value == null ? "" : String.valueOf(value).trim();
        return switch (status.toLowerCase(Locale.ROOT)) {
            case "0", "approved", "success", "paid" -> PaymentStatus.PAID;
            case "1", "2", "created", "pending" -> PaymentStatus.QR_CREATED;
            case "3", "declined", "failed", "fail" -> PaymentStatus.FAILED;
            case "4", "cancelled", "canceled" -> PaymentStatus.CANCELLED;
            default -> PaymentStatus.REJECTED;
        };
    }

    private String callbackText(Map<String, Object> payload, String... keys) {
        for (String key : keys) {
            Object value = payload.get(key);
            if (value != null && !String.valueOf(value).isBlank()) {
                return String.valueOf(value).trim();
            }
        }
        return null;
    }

    private boolean hasCallbackSignature(Map<String, Object> payload, String signatureHeader) {
        return (signatureHeader != null && !signatureHeader.isBlank())
                || callbackText(payload, "hash", "signature", "hmac") != null;
    }

    private String statusMessage(PaymentStatus status) {
        return switch (status) {
            case PENDING -> "Payment order created.";
            case PAID_PENDING_REVIEW -> "Payment detected. Waiting for admin review.";
            case QR_CREATED -> "QR created. Waiting for PayWay payment callback.";
            case CHECKOUT_CREATED -> "Checkout created. Waiting for PayWay payment callback.";
            case PAID -> "Payment verified. Template unlocked.";
            case FAILED -> "Payment failed.";
            case CANCELLED -> "Payment was cancelled.";
            case EXPIRED -> "Payment order expired.";
            case REJECTED -> "Payment was rejected during verification.";
        };
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException exception) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not serialize PayWay callback");
        }
    }

    private record TelegramAmount(BigDecimal amount, String currency) {
    }

    private record TelegramAmountPattern(Pattern pattern, int amountGroup, int currencyGroup, String fixedCurrency) {
    }
}
