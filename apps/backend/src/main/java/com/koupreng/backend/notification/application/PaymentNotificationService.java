package com.koupreng.backend.notification.application;

import com.koupreng.backend.notification.domain.*;
import com.koupreng.backend.notification.infrastructure.persistence.NotificationRepository;
import com.koupreng.backend.payment.infrastructure.config.PaymentProperties;
import com.koupreng.backend.subscription.domain.Subscription;
import com.koupreng.backend.payment.domain.TemplatePaymentOrder;
import com.koupreng.backend.payment.application.HostedAbaCheckout;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;

@Service
@Transactional(propagation = Propagation.MANDATORY)
public class PaymentNotificationService {
    private final NotificationRepository repository;
    private final PaymentProperties properties;
    public PaymentNotificationService(NotificationRepository repository, PaymentProperties properties) {
        this.repository = repository;
        this.properties = properties;
    }

    @org.springframework.beans.factory.annotation.Autowired
    private TelegramOwnerNotifications ownerNotifications;
    @org.springframework.beans.factory.annotation.Autowired
    private com.koupreng.backend.telegram.application.TelegramDeliveryPresentation presentation;
    @org.springframework.beans.factory.annotation.Autowired
    private com.koupreng.backend.notification.application.port.WebPushGateway push;

    public void subscriptionReview(Subscription order, boolean matched) {
        if (ownerNotifications != null) ownerNotifications.subscription(order, matched ? "matched" : "review",
                matched ? "បានផ្គូផ្គងការទូទាត់ / Payment matched. Bank verification pending."
                        : "ត្រូវការពិនិត្យការទូទាត់ / Payment requires review");
    }

    public void subscriptionPending(Subscription order) {
        if (ownerNotifications != null) ownerNotifications.subscription(order, "pending",
                "កំពុងរង់ចាំការទូទាត់ / Subscription payment pending");
        enqueue("subscription-pending:" + order.getOrderCode(), "NEW SUBSCRIPTION PAYMENT",
                "Order: " + order.getOrderCode() + "\nUser: " + order.getUser().getId()
                + "\nPackage: " + order.getSubscriptionPackage().getCode()
                + "\nExpected: " + order.getCurrency() + " " + order.getAmount()
                + "\nPayer: " + order.getPayerName() + "\nABA Account: ***" + order.getPayerAccountLast3()
                + "\nMethod: " + (HostedAbaCheckout.PROVIDER.equals(order.getProvider()) ? "ABA Hosted Checkout" : "ABA PayWay Static Link")
                + "\nOrder Status: PENDING_PAYMENT\nPayment Status: PENDING"
                + "\nCreated: " + order.getCreatedAt() + "\nExpires: " + order.getPaymentExpiresAt()
                + "\nAwaiting genuine ABA merchant payment notification.");
    }

    public void templateReview(TemplatePaymentOrder order) {
        enqueue("template-review:" + order.getOrderCode(), "TEMPLATE PAYMENT REVIEW REQUEST",
                "Order: " + order.getOrderCode() + "\nUser: " + order.getUser().getId()
                + "\nTemplate: " + order.getTemplateName() + "\nExpected: " + order.getCurrency() + " " + order.getAmount()
                + "\nStatus: PENDING REVIEW\nBuyer request is not payment evidence. Template remains locked.");
    }

    public void templateConfirmed(TemplatePaymentOrder order) {
        if (ownerNotifications != null) ownerNotifications.templateConfirmed(order);
        recordOwnerPayment("in-app:template-paid:" + order.getOrderCode(), order.getUser());
    }

    public void subscriptionConfirmed(Subscription order) {
        if (ownerNotifications != null) ownerNotifications.subscription(order, "activated",
                "កញ្ចប់សេវាកម្មបានដំណើរការ / Payment verified and subscription activated");
        recordOwnerPayment("in-app:subscription-paid:" + order.getOrderCode(), order.getUser());
        enqueue("subscription-paid:" + order.getOrderCode(), "SUBSCRIPTION CONFIRMED",
                "Order: " + order.getOrderCode() + "\nPackage: " + order.getSubscriptionPackage().getCode()
                + "\nAmount: " + order.getCurrency() + " " + order.getPaidAmount()
                + "\nABA Transaction: " + order.getPaywayTransactionId()
                + "\nSource: " + order.getConfirmSource() + "\nStatus: ACTIVE\nSubscription activated successfully.");
    }

    private void recordOwnerPayment(String key, com.koupreng.backend.user.domain.AppUser user) {
        if (push == null || !push.configured() || repository.existsByPaymentDeliveryKey(key)) return;
        Notification notification = new Notification();
        notification.setUser(user);
        notification.setType(NotificationType.PAYMENT_CONFIRMED);
        notification.setChannel(NotificationChannel.SYSTEM);
        notification.setStatus(NotificationStatus.SENT);
        notification.setPaymentDeliveryKey(key);
        notification.setTitle("Payment verified");
        notification.setSentAt(Instant.now());
        repository.save(notification);
    }

    private void enqueue(String key, String title, String message) {
        if (repository.existsByPaymentDeliveryKey(key)) return;
        Notification notification = new Notification();
        notification.setPaymentDeliveryKey(key);
        notification.setChannel(NotificationChannel.TELEGRAM);
        notification.setStatus(NotificationStatus.PENDING);
        notification.setTitle(title);
        notification.setMessage(message);
        if(presentation!=null && presentation.enabled()) {
            String reference=key.substring(key.indexOf(':')+1);
            String state=key.startsWith("subscription-paid:")?"ACTIVE":key.startsWith("template-review:")?"REVIEW_REQUIRED":"PENDING";
            String amount=message.lines().filter(line->line.startsWith("Amount: ")||line.startsWith("Expected: ")).findFirst().orElse("").replaceFirst("^[^:]+: ","");
            presentation.annotateAdmin(notification,reference,state,amount);
        }
        notification.setRecipientTelegramId(properties.getTelegramGroupIds().split(",")[0].trim());
        notification.setNextDeliveryAt(Instant.now());
        // Stored in the order's transaction. The dispatcher can only read committed rows.
        repository.save(notification);
    }
}
