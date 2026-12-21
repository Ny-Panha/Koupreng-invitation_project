package com.koupreng.backend.rsvp.domain;

import com.koupreng.backend.guest.domain.Guest;
import com.koupreng.backend.invitation.domain.UserInvitation;
import jakarta.persistence.*;
import lombok.Data;
import java.time.Instant;

@Data
@Entity
@Table(name = "rsvps")
public class Rsvp {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "rsvp_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "invitation_id", nullable = false)
    private UserInvitation invitation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "guest_id")
    private Guest guest;

    @Enumerated(EnumType.STRING)
    @Column(name = "response_status", length = 50)
    private RsvpStatus responseStatus;

    @Column(name = "attendee_count")
    private Integer attendeeCount;

    @Column(columnDefinition = "TEXT")
    private String message;

    @Column(name = "wish_public_consent", nullable = false)
    private boolean wishPublicConsent;

    @Column(name = "wish_approved", nullable = false)
    private boolean wishApproved;

    @Column(name = "meal_preference", length = 255)
    private String mealPreference;

    @Column(name = "responded_at")
    private Instant respondedAt;

    @PrePersist
    @PreUpdate
    protected void onRespond() {
        respondedAt = Instant.now();
    }
}
