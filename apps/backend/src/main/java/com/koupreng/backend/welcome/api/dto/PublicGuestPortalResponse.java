package com.koupreng.backend.welcome.api.dto;

public record PublicGuestPortalResponse(
        String guestDisplayName,
        String rsvpStatus,
        Integer seatCount,
        PublicSeatLookupResponse.SeatMatch match,
        PublicSeatLookupResponse.FloorPlanView floorPlan
) {}
