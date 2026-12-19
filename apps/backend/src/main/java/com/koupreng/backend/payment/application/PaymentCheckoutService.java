package com.koupreng.backend.payment.application;

import com.koupreng.backend.payment.api.dto.CheckoutRequest;
import com.koupreng.backend.payment.api.dto.CheckoutResponse;
import com.koupreng.backend.payment.api.dto.PaymentHistoryResponse;
import com.koupreng.backend.payment.api.dto.PaymentProviderCapability;
import com.koupreng.backend.payment.api.dto.PaymentReceiptResponse;
import com.koupreng.backend.payment.domain.PaymentStatus;
import com.koupreng.backend.payment.domain.TemplatePaymentOrder;
import com.koupreng.backend.payment.infrastructure.persistence.HostedPaymentIntents;
import com.koupreng.backend.payment.infrastructure.persistence.PaymentCheckoutKeys;
import com.koupreng.backend.payment.infrastructure.persistence.TemplatePaymentOrderRepository;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.subscription.api.dto.SubscriptionPurchaseRequest;
import com.koupreng.backend.subscription.application.SubscriptionService;
import com.koupreng.backend.subscription.infrastructure.persistence.SubscriptionRepository;
import com.koupreng.backend.user.application.CurrentUserService;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PaymentCheckoutService {
    private final CurrentUserService users;
    private final PaymentHistoryService history;
    private final SubscriptionService subscriptions;
    private final TemplatePaymentService templates;
    private final PaymentCheckoutKeys keys;
    private final SubscriptionRepository subscriptionOrders;
    private final TemplatePaymentOrderRepository templateOrders;
    private final HostedAbaCheckout hosted;
    private final HostedPaymentIntents hostedIntents;

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public CheckoutResponse create(Authentication authentication, String key, CheckoutRequest request) {
        if (!key.matches("[A-Za-z0-9_-]{16,128}")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_IDEMPOTENCY_KEY",
                    "Idempotency-Key must be 16 to 128 letters, digits, hyphens or underscores");
        }
        long userId = users.currentUser(authentication).getId();
        var entry = keys.lock(userId, key, request.purpose().name(), request.productId());
        if (!entry.purpose().equals(request.purpose().name()) || entry.productId() != request.productId()) {
            throw new ApiException(HttpStatus.CONFLICT, "IDEMPOTENCY_KEY_CONFLICT",
                    "Idempotency-Key was used for a different purchase");
        }
        String code = entry.orderCode();
        if (code == null) {
            code = switch (request.purpose()) {
                case TEMPLATE -> templates.createCatalogCheckout(authentication, request.productId(),
                        request.payerName(), request.payerAccountLast3()).getOrderCode();
                case SUBSCRIPTION -> subscriptions.purchase(authentication, subscriptionRequest(request)).getOrderCode();
            };
            keys.associate(userId, key, code);
        }
        return response(history.getOwned(authentication, code));
    }

    @Transactional(readOnly = true)
    public CheckoutResponse get(Authentication authentication, String orderCode) {
        return response(history.getOwned(authentication, orderCode));
    }

    @Transactional(readOnly = true)
    public PaymentReceiptResponse receipt(Authentication authentication, String orderCode) {
        return history.receiptOwned(authentication, orderCode);
    }

    @Transactional
    public CheckoutResponse cancel(Authentication authentication, String rawCode) {
        String code = rawCode.trim().toUpperCase(Locale.ROOT);
        long userId = users.currentUser(authentication).getId();
        var template = templateOrders.findForUpdateByOrderCode(code);
        if (template.isPresent()) {
            var order = template.get();
            requireOwner(userId, order.getUser().getId());
            requireCancellable(order.getProvider(), order.getStatus().name(), order.getExpiresAt());
            order.setStatus(PaymentStatus.CANCELLED);
            hostedIntents.close(code);
            return response(PaymentHistoryResponse.from(order));
        }
        var order = subscriptionOrders.findForUpdateByOrderCode(code)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Payment order not found"));
        requireOwner(userId, order.getUser().getId());
        if ("PENDING".equals(order.getPaymentStatus()) && !"PENDING_PAYMENT".equals(order.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "Payment requires review");
        }
        requireCancellable(order.getProvider(), order.getPaymentStatus(), order.getPaymentExpiresAt());
        order.setStatus("CANCELLED");
        order.setPaymentStatus("CANCELLED");
        hostedIntents.close(code);
        return response(PaymentHistoryResponse.from(order));
    }

    public List<PaymentProviderCapability> capabilities() {
        return List.of(
                new PaymentProviderCapability(HostedAbaCheckout.PROVIDER, hosted.enabled(), "HOSTED_HANDOFF",
                        hosted.configured(), HostedAbaCheckout.MERCHANT, HostedAbaCheckout.CURRENCY,
                        false, false, hosted.telegramAutoSettlement(), true),
                new PaymentProviderCapability(TemplatePaymentOrder.PROVIDER_ABA_PAYWAY_STATIC_TELEGRAM,
                        true, "STATIC_LINK", true, null, "USD", false, false, false, true));
    }

    private void requireOwner(long userId, Long ownerId) {
        if (!Long.valueOf(userId).equals(ownerId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Payment order not found");
        }
    }

    private void requireCancellable(String provider, String status, Instant expiresAt) {
        if (!HostedAbaCheckout.PROVIDER.equals(provider)
                || (!"CANCELLED".equals(status) && (!"PENDING".equals(status)
                    || expiresAt == null || !expiresAt.isAfter(Instant.now())))) {
            throw new ApiException(HttpStatus.CONFLICT, "LOCAL_CHECKOUT_CANNOT_BE_CANCELLED",
                    "Only an open local hosted checkout can be cancelled");
        }
    }

    private SubscriptionPurchaseRequest subscriptionRequest(CheckoutRequest request) {
        var purchase = new SubscriptionPurchaseRequest();
        purchase.setPackageId(request.productId());
        purchase.setPayerName(request.payerName());
        purchase.setPayerAccountLast3(request.payerAccountLast3());
        return purchase;
    }

    private CheckoutResponse response(PaymentHistoryResponse order) {
        PaymentStatus status = order.getStatus();
        if (status == PaymentStatus.PENDING && order.getExpiresAt() != null
                && !order.getExpiresAt().isAfter(Instant.now())) {
            status = PaymentStatus.EXPIRED;
        }
        String link = status == PaymentStatus.PENDING ? order.getPaymentLink() : null;
        String name = order.getTemplateName() != null ? order.getTemplateName() : order.getPackageName();
        var checkout = new CheckoutResponse.Checkout(link, order.getExpiresAt(), null, null, null);
        return new CheckoutResponse(order.getOrderCode(), order.getOrderCode(), order.getProvider(),
                order.getItemType(), name, order.getAmount().toPlainString(), order.getCurrency(),
                status == PaymentStatus.PAID_PENDING_REVIEW ? "REVIEW_REQUIRED" : status.name(),
                HostedAbaCheckout.merchantFor(order.getProvider()), order.getPaymentNote(), checkout);
    }
}
