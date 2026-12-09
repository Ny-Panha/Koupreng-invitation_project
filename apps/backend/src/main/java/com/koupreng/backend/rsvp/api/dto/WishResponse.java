package com.koupreng.backend.rsvp.api.dto;

import com.koupreng.backend.guest.domain.Guest;
import com.koupreng.backend.rsvp.domain.Rsvp;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WishResponse {

    private Long rsvpId;
    private Long guestId;
    private String guestName;
    private String message;
    private boolean wishPublicConsent;
    private boolean wishApproved;
    private Instant respondedAt;

    public static WishResponse from(Rsvp rsvp) {
        Guest guest = rsvp.getGuest();
        return WishResponse.builder()
                .rsvpId(rsvp.getId())
                .guestId(guest == null ? null : guest.getId())
                .guestName(guest == null ? null : guest.getGuestName())
                .message(rsvp.getMessage())
                .wishPublicConsent(rsvp.isWishPublicConsent())
                .wishApproved(rsvp.isWishApproved())
                .respondedAt(rsvp.getRespondedAt())
                .build();
    }
}
