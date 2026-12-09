package com.koupreng.backend.subscription.domain;

import com.koupreng.backend.user.domain.AppUser;
import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.Instant;

@Data
@Entity
@Table(name = "subscriptions")
public class Subscription {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "subscription_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "package_id", nullable = false)
    private SubscriptionPackage subscriptionPackage;

    @Column(name = "benefits_snapshot", columnDefinition = "JSON")
    private String benefitsSnapshot;

    @Column(name = "start_date")
    private Instant startDate;

    @Column(name = "end_date")
    private Instant endDate;

    @Column(name = "order_code", unique = true, length = 50)
    private String orderCode;

    @Column(precision = 10, scale = 2)
    private BigDecimal amount;

    @Column(name = "paid_amount", precision = 10, scale = 2)
    private BigDecimal paidAmount;

    @Column(nullable = false, length = 10)
    private String currency = "USD";

    @Column(length = 80)
    private String provider;

    @Column(name = "payment_link", columnDefinition = "TEXT")
    private String paymentLink;

    @Column(name = "payment_note", length = 120)
    private String paymentNote;

    @Column(name = "payer_name", length = 120)
    private String payerName;

    @Column(name = "payer_account_last3", length = 3)
    private String payerAccountLast3;

    @Column(name = "payment_expires_at")
    private Instant paymentExpiresAt;

    @Column(name = "payway_transaction_id", unique = true, length = 100)
    private String paywayTransactionId;

    @Column(name = "payway_approval_code", length = 100)
    private String paywayApprovalCode;

    @Column(name = "payway_payer_name", length = 120)
    private String paywayPayerName;

    @Column(name = "payment_detected_at")
    private Instant paymentDetectedAt;

    @Column(name = "payment_raw_source", columnDefinition = "TEXT")
    private String paymentRawSource;

    @Column(name = "payment_evidence_reference", length = 255)
    private String paymentEvidenceReference;

    @Column(name = "payment_remark", length = 120)
    private String paymentRemark;

    @Column(name = "payment_status", length = 50)
    private String paymentStatus;

    @Column(name = "paid_at")
    private Instant paidAt;

    @Column(name = "confirm_source", length = 50)
    private String confirmSource;

    @Column(name = "confirmed_by", length = 120)
    private String confirmedBy;

    @Column(name = "confirmed_at")
    private Instant confirmedAt;

    @Column(name = "grant_source", nullable = false, length = 30)
    private String grantSource = "PAID_ORDER";

    @Column(name = "grant_reason", length = 240)
    private String grantReason;

    @Column(name = "granted_by_admin_id")
    private Long grantedByAdminId;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    @Column(name = "revoked_by_admin_id")
    private Long revokedByAdminId;

    @Column(name = "revoke_reason", length = 240)
    private String revokeReason;

    @Column(length = 50, nullable = false)
    private String status = "PENDING_PAYMENT";

    @Column(name = "is_active", nullable = false)
    private boolean isActive = false;

    /** Existing V18 generated column, used to lock through the unique active slot. */
    @Column(name = "active_slot", insertable = false, updatable = false)
    private Byte activeSlot;

    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at")
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        if (currency == null || currency.isBlank()) {
            currency = "USD";
        }
        if (grantSource == null || grantSource.isBlank()) {
            grantSource = "PAID_ORDER";
        }
        if (status == null || status.isBlank()) {
            status = isActive ? "ACTIVE" : "PENDING_PAYMENT";
        }
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }
}
