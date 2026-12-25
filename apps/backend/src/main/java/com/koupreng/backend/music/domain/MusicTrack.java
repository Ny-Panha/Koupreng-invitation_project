package com.koupreng.backend.music.domain;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

@Data
@Entity
@Table(name = "music_tracks")
public class MusicTrack {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "track_code", nullable = false, unique = true, length = 120)
    private String trackCode;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "title_en", length = 200)
    private String titleEn;

    @Column(length = 200)
    private String artist;

    @Column(length = 300)
    private String description;

    @Column(length = 20)
    private String duration;

    @Column(name = "cover_class", nullable = false, length = 32)
    private String coverClass = "cover-1";

    @Column(name = "file_url", nullable = false, length = 1000)
    private String fileUrl;

    @Column(name = "source_url", length = 1000)
    private String sourceUrl;

    @Column(name = "storage_key", nullable = false, length = 1000)
    private String storageKey;

    @Column(name = "storage_provider", nullable = false, length = 40)
    private String storageProvider;

    @Column(name = "mime_type", nullable = false, length = 100)
    private String mimeType = "audio/mpeg";

    @Column(name = "file_size", nullable = false)
    private long fileSize;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder = 100;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();
}
