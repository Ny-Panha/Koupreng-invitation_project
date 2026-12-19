package com.koupreng.backend.welcome.api.dto;

import com.koupreng.backend.seating.api.dto.SeatingLayoutRequest;

import java.util.List;

public record PublicSeatLookupResponse(
        String status,
        String seatLookupMode,
        List<Candidate> candidates,
        SeatMatch match,
        FloorPlanView floorPlan
) {
    public record Candidate(
            Long candidateId,
            String candidateRef,
            String displayName,
            String verificationMethod,
            String hint
    ) {}

    public record SeatMatch(
            String guestDisplayName,
            boolean assigned,
            Long tableId,
            String tableName,
            String tableLabel,
            String seatLabel,
            Integer seatCount,
            String directionKm,
            String directionEn,
            String guestPortalToken
    ) {
        public SeatMatch(
                String guestDisplayName,
                boolean assigned,
                Long tableId,
                String tableName,
                String tableLabel,
                String seatLabel,
                Integer seatCount,
                String directionKm,
                String directionEn
        ) {
            this(guestDisplayName, assigned, tableId, tableName, tableLabel, seatLabel, seatCount, directionKm, directionEn, null);
        }
    }

    public record TableMarker(
            Long tableId,
            String tableName,
            String tableLabel,
            Integer capacity,
            Double x,
            Double y
    ) {}

    public record FloorPlanView(
            List<TableMarker> tables,
            SeatingLayoutRequest.Venue venue
    ) {}
}
