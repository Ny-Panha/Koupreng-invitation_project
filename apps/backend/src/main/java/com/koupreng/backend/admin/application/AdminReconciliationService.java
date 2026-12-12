package com.koupreng.backend.admin.application;

import com.koupreng.backend.admin.api.dto.AdminPaymentEvidenceResponse;
import com.koupreng.backend.admin.api.dto.AdminPaymentEvidenceResponse.CandidateAlert;
import com.koupreng.backend.admin.api.dto.AdminPaymentEvidenceResponse.EvidenceRecord;
import com.koupreng.backend.admin.api.dto.AdminSubscriptionSummaryResponse;
import com.koupreng.backend.payment.domain.PaymentEvidence;
import com.koupreng.backend.payment.domain.PaymentStatus;
import com.koupreng.backend.payment.domain.TemplatePaymentOrder;
import com.koupreng.backend.payment.infrastructure.persistence.PaymentEvidenceRepository;
import com.koupreng.backend.payment.infrastructure.persistence.TemplatePaymentOrderRepository;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.subscription.application.PackageSnapshot;
import com.koupreng.backend.subscription.domain.Subscription;
import com.koupreng.backend.subscription.domain.SubscriptionPackage;
import com.koupreng.backend.subscription.infrastructure.persistence.SubscriptionRepository;
import com.koupreng.backend.user.domain.AppUser;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Read-only reconciliation and subscription lifecycle service for admin operations.
 */
@Service
@Transactional(readOnly = true)
public class AdminReconciliationService {

    private final TemplatePaymentOrderRepository orderRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final PaymentEvidenceRepository evidenceRepository;

    public AdminReconciliationService(
            TemplatePaymentOrderRepository orderRepository,
            SubscriptionRepository subscriptionRepository,
            PaymentEvidenceRepository evidenceRepository
    ) {
        this.orderRepository = orderRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.evidenceRepository = evidenceRepository;
    }

    public AdminPaymentEvidenceResponse getPaymentEvidence(String rawOrderCode) {
        if (rawOrderCode == null || rawOrderCode.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Order code is required");
        }
        String code = rawOrderCode.trim().toUpperCase(Locale.ROOT);

        Optional<TemplatePaymentOrder> optOrder = orderRepository.findByOrderCode(code);
        if (optOrder.isPresent()) {
            return buildTemplateEvidence(optOrder.get());
        }

        Optional<Subscription> optSub = subscriptionRepository.findByOrderCode(code);
        if (optSub.isPresent() && !PackageSnapshot.isAdminGrant(optSub.get())) {
            return buildSubscriptionEvidence(optSub.get());
        }

        throw new ApiException(HttpStatus.NOT_FOUND, "Payment order not found");
    }

    public ReconciliationQueue listEvidenceForReview(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Use a nonnegative page and a page size from 1 to 100");
        }
        var records = evidenceRepository.findByOutcomeIn(List.of("UNMATCHED", "REVIEW_REQUIRED", "MATCHED_UNVERIFIED"),
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "receivedAt", "transactionId")));
        return new ReconciliationQueue(records.stream().map(e -> new ReviewEvidence(e.getTransactionId(),
                e.getAmount(), e.getCurrency(), e.getOutcome(), e.getOrderCode(), e.isTrusted(), e.getReceivedAt()))
                .toList(), records.getTotalElements());
    }

    public record ReconciliationQueue(List<ReviewEvidence> items, long total) { }
    public record ReviewEvidence(String transactionId, BigDecimal amount, String currency, String outcome,
            String orderCode, boolean trusted, Instant receivedAt) { }

    public List<AdminSubscriptionSummaryResponse> listSubscriptions() {
        return subscriptionRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toSubscriptionSummary)
                .toList();
    }

    public List<AdminSubscriptionSummaryResponse> customerSubscriptions(Long userId) {
        return subscriptionRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toSubscriptionSummary)
                .toList();
    }

    private AdminPaymentEvidenceResponse buildTemplateEvidence(TemplatePaymentOrder order) {
        AppUser user = order.getUser();
        PaymentEvidence matched = findEvidence(order.getPaywayTransactionId(), order.getOrderCode());
        List<CandidateAlert> candidates = findCandidateAlerts(order.getAmount(), order.getCurrency());
        long competing = countCompetingPendingOrders(order.getOrderCode(), order.getAmount(), order.getCurrency());

        return new AdminPaymentEvidenceResponse(
                order.getOrderCode(),
                "TEMPLATE",
                order.getStatus() != null ? order.getStatus().name() : PaymentStatus.PENDING.name(),
                order.getAmount(),
                order.getPaidAmount(),
                order.getCurrency(),
                order.getProvider(),
                order.getTemplateName() != null ? order.getTemplateName() : order.getPackageName(),
                user != null ? user.getId() : null,
                user != null ? user.getFullName() : null,
                user != null ? user.getEmail() : null,
                null,
                null,
                order.getPaymentNote(),
                order.getPaymentLink(),
                order.getPaywayTransactionId(),
                order.getPaywayApprovalCode(),
                order.getConfirmSource(),
                order.getConfirmedBy(),
                order.getConfirmedAt(),
                order.getPaidAt(),
                order.getExpiresAt(),
                order.getCreatedAt(),
                order.getTelegramMessageId(),
                order.getTelegramSenderUsername(),
                order.getRawTelegramMessage(),
                toEvidenceRecord(matched),
                candidates,
                competing
        );
    }

    private AdminPaymentEvidenceResponse buildSubscriptionEvidence(Subscription sub) {
        AppUser user = sub.getUser();
        SubscriptionPackage plan = resolvePlanSafe(sub);
        PaymentEvidence matched = findEvidence(sub.getPaywayTransactionId(), sub.getOrderCode());
        List<CandidateAlert> candidates = findCandidateAlerts(sub.getAmount(), sub.getCurrency());
        long competing = countCompetingPendingOrders(sub.getOrderCode(), sub.getAmount(), sub.getCurrency());

        String normalizedStatus = sub.getPaymentStatus();
        if ("PENDING".equalsIgnoreCase(normalizedStatus) && "REVIEW_REQUIRED".equalsIgnoreCase(sub.getStatus())) {
            normalizedStatus = PaymentStatus.PAID_PENDING_REVIEW.name();
        }

        return new AdminPaymentEvidenceResponse(
                sub.getOrderCode(),
                "SUBSCRIPTION",
                normalizedStatus != null ? normalizedStatus : PaymentStatus.PENDING.name(),
                sub.getAmount(),
                sub.getPaidAmount(),
                sub.getCurrency(),
                sub.getProvider(),
                plan != null ? plan.getPackageName() : "Subscription Package",
                user != null ? user.getId() : null,
                user != null ? user.getFullName() : null,
                user != null ? user.getEmail() : null,
                sub.getPayerName(),
                sub.getPayerAccountLast3(),
                sub.getPaymentNote(),
                sub.getPaymentLink(),
                sub.getPaywayTransactionId(),
                sub.getPaywayApprovalCode(),
                sub.getConfirmSource(),
                sub.getConfirmedBy(),
                sub.getConfirmedAt(),
                sub.getPaidAt(),
                sub.getPaymentExpiresAt(),
                sub.getCreatedAt(),
                null,
                null,
                sub.getPaymentRawSource(),
                toEvidenceRecord(matched),
                candidates,
                competing
        );
    }

    private PaymentEvidence findEvidence(String transactionId, String orderCode) {
        if (transactionId != null && !transactionId.isBlank()) {
            Optional<PaymentEvidence> byId = evidenceRepository.findById(transactionId.trim());
            if (byId.isPresent()) {
                return byId.get();
            }
        }
        if (orderCode != null && !orderCode.isBlank()) {
            return evidenceRepository.findFirstByOrderCode(orderCode.trim()).orElse(null);
        }
        return null;
    }

    private List<CandidateAlert> findCandidateAlerts(BigDecimal amount, String currency) {
        if (amount == null || currency == null || currency.isBlank()) {
            return List.of();
        }
        return evidenceRepository.findByAmountAndCurrencyOrderByReceivedAtDesc(amount, currency).stream()
                .limit(6)
                .map(e -> new CandidateAlert(
                        e.getTransactionId(),
                        e.getPayerName(),
                        e.getPayerLast3(),
                        e.getApprovalCode(),
                        e.getOutcome(),
                        e.isTrusted(),
                        e.getOrderCode(),
                        e.getMerchantMessageAt(),
                        e.getReceivedAt()
                ))
                .toList();
    }

    private long countCompetingPendingOrders(String currentOrderCode, BigDecimal amount, String currency) {
        if (amount == null || currency == null || currency.isBlank()) {
            return 0L;
        }
        Instant now = Instant.now();
        long templateCompeting = orderRepository.findByStatusInOrderByCreatedAtDesc(
                        List.of(PaymentStatus.PENDING, PaymentStatus.PAID_PENDING_REVIEW))
                .stream()
                .filter(o -> !o.getOrderCode().equalsIgnoreCase(currentOrderCode))
                .filter(o -> o.getExpiresAt() == null || o.getExpiresAt().isAfter(now))
                .filter(o -> currency.equalsIgnoreCase(o.getCurrency())
                        && o.getAmount() != null && o.getAmount().compareTo(amount) == 0)
                .count();
        long subCompeting = subscriptionRepository.findAll().stream()
                .filter(s -> s.getOrderCode() != null && !s.getOrderCode().equalsIgnoreCase(currentOrderCode))
                .filter(s -> "PENDING".equalsIgnoreCase(s.getPaymentStatus()))
                .filter(s -> s.getPaymentExpiresAt() == null || s.getPaymentExpiresAt().isAfter(now))
                .filter(s -> currency.equalsIgnoreCase(s.getCurrency())
                        && s.getAmount() != null && s.getAmount().compareTo(amount) == 0)
                .count();
        return templateCompeting + subCompeting;
    }

    private AdminSubscriptionSummaryResponse toSubscriptionSummary(Subscription sub) {
        AppUser user = sub.getUser();
        SubscriptionPackage plan = resolvePlanSafe(sub);
        boolean isAdminGrant = PackageSnapshot.isAdminGrant(sub);
        Instant now = Instant.now();
        boolean effective = PackageSnapshot.eligible(sub, now);
        String status = effective ? "ACTIVE" : sub.getStatus();
        if (("ACTIVE".equals(status) || "SCHEDULED".equals(status)) && sub.getEndDate() != null
                && !sub.getEndDate().isAfter(now)) {
            status = "EXPIRED";
        }
        String source = "DEMO_ADMIN_GRANT".equals(sub.getConfirmSource())
                ? "DEMO_ADMIN_GRANT"
                : isAdminGrant ? "ADMIN_GRANT" : "SUBSCRIPTION_ORDER";
        String grantSource = sub.getGrantSource() != null
                ? sub.getGrantSource()
                : isAdminGrant ? "ADMIN_GRANT" : "PAID_ORDER";
        return new AdminSubscriptionSummaryResponse(
                sub.getId(),
                user != null ? user.getId() : null,
                user != null ? user.getFullName() : null,
                user != null ? user.getEmail() : null,
                plan != null ? plan.getId() : null,
                plan != null ? plan.getCode() : null,
                plan != null ? plan.getPackageName() : "Subscription Package",
                sub.getOrderCode(),
                sub.getAmount(),
                sub.getCurrency(),
                status,
                sub.getPaymentStatus(),
                source,
                effective,
                sub.getStartDate(),
                sub.getEndDate(),
                sub.getConfirmSource(),
                sub.getConfirmedBy(),
                sub.getCreatedAt(),
                grantSource,
                sub.getGrantReason(),
                sub.getGrantedByAdminId(),
                sub.getRevokedAt(),
                sub.getRevokeReason()
        );
    }

    private SubscriptionPackage resolvePlanSafe(Subscription sub) {
        try {
            return PackageSnapshot.resolve(sub);
        } catch (ApiException ignored) {
            return sub.getSubscriptionPackage();
        }
    }

    private EvidenceRecord toEvidenceRecord(PaymentEvidence e) {
        if (e == null) {
            return null;
        }
        return new EvidenceRecord(
                e.getTransactionId(),
                e.getAmount(),
                e.getCurrency(),
                e.getPayerName(),
                e.getPayerLast3(),
                e.getApprovalCode(),
                e.getRemark(),
                e.isTrusted(),
                e.getVerificationMethod(),
                e.getVerifiedBy(),
                e.getVerifiedAt(),
                e.getVerifiedMerchant(),
                e.getVerificationNotes(),
                e.getOutcome(),
                e.getMerchantMessageAt(),
                e.getReceivedAt()
        );
    }
}
