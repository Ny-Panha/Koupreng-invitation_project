package com.koupreng.backend.music.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class MusicTrackModels {

    private MusicTrackModels() { }

    public record MusicTrackResponse(
            Long id,
            String trackCode,
            String title,
            String titleEn,
            String artist,
            String description,
            String duration,
            String coverClass,
            String fileUrl,
            String sourceUrl,
            String storageProvider,
            String mimeType,
            long fileSize,
            Instant createdAt
    ) { }

    public record ImportMusicUrlRequest(
            @NotBlank(message = "Song link URL is required")
            @Size(max = 1000, message = "URL is too long")
            String url,
            @Size(max = 200, message = "Title must be 200 characters or fewer")
            String title,
            @Size(max = 200, message = "Artist must be 200 characters or fewer")
            String artist,
            @Size(max = 300, message = "Description must be 300 characters or fewer")
            String description
    ) { }
}
