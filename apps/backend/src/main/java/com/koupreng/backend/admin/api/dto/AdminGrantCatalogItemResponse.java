package com.koupreng.backend.admin.api.dto;

import java.math.BigDecimal;
import java.util.Set;

public record AdminGrantCatalogItemResponse(
        Long id,
        long revision,
        String code,
        String packageName,
        String description,
        BigDecimal catalogPrice,
        String currency,
        String billingInterval,
        Integer durationDays,
        Integer maxInvitations,
        Integer maxGuests,
        Integer maxGuestsPerInvitation,
        Integer maxTeamMembers,
        boolean active,
        boolean publicVisible,
        Set<String> eligibleFeatures
) {
}
