package com.koupreng.backend.memory.domain;

import com.koupreng.backend.invitation.domain.UserInvitation;
import com.koupreng.backend.user.domain.AppUser;
import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

@Data
@Entity
@Table(name = "event_memories")
public class EventMemory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "memory_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "invitation_id", nullable = false)
    private UserInvitation invitation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "uploaded_by_user_id")
    private AppUser uploadedByUser;

    @Enumerated(EnumType.STRING)
    @Column(name = "uploader_role", nullable = false, length = 30)
    private MemoryUploaderRole uploaderRole;

    @Column(name = "uploader_name", length = 150)
    private String uploaderName;

    @Column(name = "album_name", length = 120)
    private String albumName;

    @Column(length = 500)
    private String caption;

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder = 1_000_001;

    @Column(name = "storage_key", nullable = false, length = 255)
    private String storageKey;

    @Column(name = "storage_provider", nullable = false, length = 40)
    private String storageProvider = "local";

    @Column(name = "mime_type", nullable = false, length = 60)
    private String mimeType;

    @Column(name = "file_size", nullable = false)
    private Long fileSize;

    private Integer width;

    private Integer height;

    @Enumerated(EnumType.STRING)
    @Column(name = "moderation_status", nullable = false, length = 30)
    private MemoryModerationStatus moderationStatus = MemoryModerationStatus.PENDING;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "moderated_by_user_id")
    private AppUser moderatedByUser;

    @Column(name = "moderated_at")
    private Instant moderatedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        if (moderationStatus == null) {
            moderationStatus = MemoryModerationStatus.PENDING;
        }
        if (storageProvider == null || storageProvider.isBlank()) {
            storageProvider = "local";
        }
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }
}

