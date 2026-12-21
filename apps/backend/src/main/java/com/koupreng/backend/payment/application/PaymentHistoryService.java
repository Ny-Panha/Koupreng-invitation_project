package com.koupreng.backend.payment.application;

import com.koupreng.backend.user.application.CurrentUserService;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.payment.api.dto.PaymentHistoryResponse;
import com.koupreng.backend.payment.api.dto.PaymentReceiptResponse;
import com.koupreng.backend.payment.api.dto.PaymentConfirmResponse;
import com.koupreng.backend.payment.api.dto.ConfirmPaymentRequest;
import com.koupreng.backend.payment.domain.TemplatePaymentOrder;
import com.koupreng.backend.subscription.domain.Subscription;
import com.koupreng.backend.subscription.application.PackageSnapshot;
import com.koupreng.backend.payment.domain.PaymentStatus;
import com.koupreng.backend.user.domain.AppUser;
import com.koupreng.backend.user.domain.Role;
import com.koupreng.backend.payment.infrastructure.persistence.TemplatePaymentOrderRepository;
import com.koupreng.backend.subscription.infrastructure.persistence.SubscriptionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;

@Service
public class PaymentHistoryService {

    private final TemplatePaymentOrderRepository orderRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final CurrentUserService currentUserService;
    private final PaymentConfirmationService paymentConfirmationService;

    public PaymentHistoryService(
            TemplatePaymentOrderRepository orderRepository,
            SubscriptionRepository subscriptionRepository,
            CurrentUserService currentUserService,
            PaymentConfirmationService paymentConfirmationService
    ) {
        this.orderRepository = orderRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.currentUserService = currentUserService;
        this.paymentConfirmationService = paymentConfirmationService;
    }

    @Transactional(readOnly = true)
    public List<PaymentHistoryResponse> listMine(Authentication authentication) {
        AppUser user = currentUserService.currentUser(authentication);
        List<PaymentHistoryResponse> templates = orderRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(PaymentHistoryResponse::from)
                .toList();
        List<PaymentHistoryResponse> subscriptions = subscriptionRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .filter(sub -> !"NOT_REQUIRED".equals(sub.getPaymentStatus()))
                .map(this::subscriptionHistory)
                .toList();

        List<PaymentHistoryResponse> combined = new java.util.ArrayList<>();
        combined.addAll(templates);
        combined.addAll(subscriptions);

        combined.sort((a, b) -> {
            if (a.getCreatedAt() == null && b.getCreatedAt() == null) return 0;
            if (a.getCreatedAt() == null) return 1;
            if (b.getCreatedAt() == null) return -1;
            return b.getCreatedAt().compareTo(a.getCreatedAt());
        });

        return combined;
    }

    @Transactional(readOnly = true)
    public PaymentHistoryResponse get(Authentication authentication, String orderCode) {
        return get(authentication, orderCode, true);
    }

    @Transactional(readOnly = true)
    public PaymentHistoryResponse getOwned(Authentication authentication, String orderCode) {
        return get(authentication, orderCode, false);
    }

    private PaymentHistoryResponse get(Authentication authentication, String orderCode, boolean allowAdmin) {
        AppUser user = currentUserService.currentUser(authentication);
        String code = normalizeOrderCode(orderCode);

        java.util.Optional<TemplatePaymentOrder> optOrder = orderRepository.findByOrderCode(code);
        if (optOrder.isPresent()) {
            TemplatePaymentOrder order = optOrder.get();
            if ((!allowAdmin || user.getRole() != Role.ADMIN)
                    && (order.getUser() == null || !Objects.equals(order.getUser().getId(), user.getId()))) {
                throw accessDenied(allowAdmin);
            }
            return PaymentHistoryResponse.from(order);
        }

        java.util.Optional<Subscription> optSub = subscriptionRepository.findByOrderCode(code);
        if (optSub.isPresent()) {
            Subscription sub = optSub.get();
            if ((!allowAdmin || user.getRole() != Role.ADMIN)
                    && (sub.getUser() == null || !Objects.equals(sub.getUser().getId(), user.getId()))) {
                throw accessDenied(allowAdmin);
            }
            if ("NOT_REQUIRED".equals(sub.getPaymentStatus())) throw new ApiException(HttpStatus.CONFLICT, "This grant is not a payment order");
            return subscriptionHistory(sub);
        }

        throw new ApiException(HttpStatus.NOT_FOUND, "Payment order not found");
    }

    @Transactional(readOnly = true)
    public PaymentReceiptResponse receipt(Authentication authentication, String orderCode) {
        return receipt(authentication, orderCode, true);
    }

    @Transactional(readOnly = true)
    public PaymentReceiptResponse receiptOwned(Authentication authentication, String orderCode) {
        return receipt(authentication, orderCode, false);
    }

    private PaymentReceiptResponse receipt(Authentication authentication, String orderCode, boolean allowAdmin) {
        AppUser user = currentUserService.currentUser(authentication);
        String code = normalizeOrderCode(orderCode);

        java.util.Optional<TemplatePaymentOrder> optOrder = orderRepository.findByOrderCode(code);
        if (optOrder.isPresent()) {
            TemplatePaymentOrder order = optOrder.get();
            if ((!allowAdmin || user.getRole() != Role.ADMIN)
                    && (order.getUser() == null || !Objects.equals(order.getUser().getId(), user.getId()))) {
                throw accessDenied(allowAdmin);
            }
            requirePaid(order.getStatus());
            return PaymentReceiptResponse.from(order);
        }

        java.util.Optional<Subscription> optSub = subscriptionRepository.findByOrderCode(code);
        if (optSub.isPresent()) {
            Subscription sub = optSub.get();
            if ((!allowAdmin || user.getRole() != Role.ADMIN)
                    && (sub.getUser() == null || !Objects.equals(sub.getUser().getId(), user.getId()))) {
                throw accessDenied(allowAdmin);
            }
            requirePaid(PaymentHistoryResponse.from(sub).getStatus());
            PaymentReceiptResponse receipt = PaymentReceiptResponse.from(sub);
            var plan = PackageSnapshot.resolve(sub);
            if (plan != null) { receipt.setItemName(plan.getPackageName()); receipt.setPackageName(plan.getPackageName()); }
            return receipt;
        }

        throw new ApiException(HttpStatus.NOT_FOUND, "Payment order not found");
    }

    @Transactional(readOnly = true)
    public List<PaymentHistoryResponse> listAll() {
        List<PaymentHistoryResponse> templates = orderRepository.findAll().stream()
                .map(PaymentHistoryResponse::from)
                .toList();
        List<PaymentHistoryResponse> subscriptions = subscriptionRepository.findAll().stream()
                .filter(sub -> !"NOT_REQUIRED".equals(sub.getPaymentStatus()))
                .map(this::subscriptionHistory)
                .toList();

        List<PaymentHistoryResponse> combined = new java.util.ArrayList<>();
        combined.addAll(templates);
        combined.addAll(subscriptions);

        combined.sort((a, b) -> {
            if (a.getCreatedAt() == null && b.getCreatedAt() == null) return 0;
            if (a.getCreatedAt() == null) return 1;
            if (b.getCreatedAt() == null) return -1;
            return b.getCreatedAt().compareTo(a.getCreatedAt());
        });

        return combined;
    }

    public PaymentConfirmResponse confirmPayment(String orderCode, BigDecimal amount, String confirmedBy) {
        return confirmPayment(orderCode, amount, confirmedBy, null);
    }

    public PaymentConfirmResponse confirmPayment(String orderCode, BigDecimal amount, String confirmedBy, String transactionId) {
        return confirmPayment(orderCode, amount, confirmedBy, transactionId, null);
    }

    public PaymentConfirmResponse confirmPayment(String orderCode, BigDecimal amount, String confirmedBy,
            String transactionId, com.koupreng.backend.payment.api.dto.BankRecordVerification bankRecord) {
        String code = normalizeOrderCode(orderCode);
        String reviewer = confirmedBy != null && !confirmedBy.isBlank() ? confirmedBy : "admin";
        java.util.Optional<TemplatePaymentOrder> optOrder = orderRepository.findByOrderCode(code);
        if (optOrder.isPresent()) {
            TemplatePaymentOrder order = optOrder.get();
            return paymentConfirmationService.confirm(new ConfirmPaymentRequest(
                    code, amount != null ? amount : order.getAmount(), reviewer, "TEMPLATE", transactionId, bankRecord
            ));
        }

        java.util.Optional<Subscription> optSub = subscriptionRepository.findByOrderCode(code);
        if (optSub.isPresent()) {
            Subscription sub = optSub.get();
            return paymentConfirmationService.confirm(new ConfirmPaymentRequest(
                    code, amount != null ? amount : sub.getAmount(), reviewer, "SUBSCRIPTION", transactionId, bankRecord
            ));
        }

        throw new ApiException(HttpStatus.NOT_FOUND, "Payment order not found");
    }

    private PaymentHistoryResponse subscriptionHistory(Subscription sub) {
        PaymentHistoryResponse response = PaymentHistoryResponse.from(sub);
        var plan = PackageSnapshot.resolve(sub);
        if (plan != null) response.setPackageName(plan.getPackageName());
        return response;
    }

    private void requirePaid(PaymentStatus status) {
        if (status != PaymentStatus.PAID) throw new ApiException(HttpStatus.CONFLICT, "A receipt is available after payment is confirmed");
    }

    private ApiException accessDenied(boolean allowAdmin) {
        return allowAdmin
                ? new ApiException(HttpStatus.FORBIDDEN, "You do not have access to this payment order")
                : new ApiException(HttpStatus.NOT_FOUND, "Payment order not found");
    }

    private String normalizeOrderCode(String orderCode) {
        if (orderCode == null || orderCode.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Order code is required");
        }
        return orderCode.trim().toUpperCase();
    }
}
