package com.koupreng.backend.welcome.api.dto;

import com.koupreng.backend.welcome.domain.SeatLookupMode;

public record WelcomeQrSettingsRequest(
        SeatLookupMode seatLookupMode,
        Boolean memoriesEnabled,
        Boolean guestUploadsEnabled,
        Boolean autoApprovePhotographer,
        Boolean active
) {}
