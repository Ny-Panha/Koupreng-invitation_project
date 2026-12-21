package com.koupreng.backend.welcome.domain;

import com.koupreng.backend.invitation.domain.UserInvitation;
import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

@Data
@Entity
@Table(name = "event_welcome_qr")
public class EventWelcomeQr {

    @Id
    @Column(name = "invitation_id")
    private Long invitationId;

    @OneToOne(fetch = FetchType.LAZY)
    @MapsId
    @JoinColumn(name = "invitation_id")
    private UserInvitation invitation;

    @Column(name = "welcome_token", nullable = false, unique = true, length = 80)
    private String welcomeToken;

    @Enumerated(EnumType.STRING)
    @Column(name = "seat_lookup_mode", nullable = false, length = 30)
    private SeatLookupMode seatLookupMode = SeatLookupMode.VERIFIED;

    @Column(name = "memories_enabled", nullable = false)
    private boolean memoriesEnabled = true;

    @Column(name = "guest_uploads_enabled", nullable = false)
    private boolean guestUploadsEnabled = false;

    @Column(name = "auto_approve_photographer", nullable = false)
    private boolean autoApprovePhotographer = true;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    @Column(name = "rotated_at")
    private Instant rotatedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        if (seatLookupMode == null) {
            seatLookupMode = SeatLookupMode.VERIFIED;
        }
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }
}
