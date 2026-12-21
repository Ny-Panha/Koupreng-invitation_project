package com.koupreng.backend.welcome.api.dto;

import java.time.LocalDate;
import java.time.LocalTime;

public record PublicWelcomeHubResponse(
        String slug,
        String title,
        String eventType,
        String hostName,
        String partnerName,
        String groomName,
        String brideName,
        LocalDate eventDate,
        LocalTime eventTime,
        String venueName,
        String venueAddress,
        String googleMapUrl,
        String languageMode,
        String portraitUrl,
        String contentJson,
        String seatLookupMode,
        boolean memoriesEnabled,
        boolean guestUploadsEnabled,
        long approvedMemoriesCount
) {}
