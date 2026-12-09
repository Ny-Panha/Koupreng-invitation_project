package com.koupreng.backend.template.domain;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Locale;
import java.util.Set;
import java.util.HashSet;
import com.koupreng.backend.invitation.domain.EventType;

@Data
@Entity
@org.hibernate.annotations.DynamicUpdate
@Table(name = "templates")
public class InvitationTemplate {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "template_id")
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true, length = 120)
    private String code;

    @ElementCollection
    @CollectionTable(name = "template_event_types", joinColumns = @JoinColumn(name = "template_id"))
    @Column(name = "event_type", nullable = false, length = 50)
    @Enumerated(EnumType.STRING)
    private Set<EventType> supportedEventTypes = new HashSet<>();

    @ElementCollection
    @CollectionTable(name = "template_languages", joinColumns = @JoinColumn(name = "template_id"))
    @Column(name = "language_mode", nullable = false, length = 20)
    private Set<String> supportedLanguages = new HashSet<>();

    @Enumerated(EnumType.STRING)
    @Column(length = 50)
    private TemplateCategory category;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "thumbnail_url", length = 1000)
    private String thumbnailUrl;

    @Column(name = "preview_url", length = 1000)
    private String previewUrl;

    @Column(precision = 10, scale = 2)
    private BigDecimal price;

    @Column(nullable = false, length = 10)
    private String currency = "USD";

    @Column(name = "is_premium", nullable = false)
    private boolean isPremium = false;

    @Column(name = "is_featured", nullable = false)
    private boolean featured = false;

    @Column(nullable = false, length = 20)
    private String status = "ACTIVE";

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 0;

    @Column(name = "primary_color", length = 50)
    private String primaryColor;

    @Column(name = "secondary_color", length = 50)
    private String secondaryColor;

    @Column(name = "background_color", length = 50)
    private String backgroundColor;

    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at")
    private Instant updatedAt;

    @Column(name = "creative_draft_json", columnDefinition = "LONGTEXT")
    private String creativeDraftJson;

    @Column(name = "creative_draft_name")
    private String creativeDraftName;

    @Column(name = "creative_draft_revision", nullable = false)
    private long creativeDraftRevision;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "creative_active_version_id")
    private CreativeTemplateVersion creativeActiveVersion;

    public boolean isCreative() {
        return creativeDraftJson != null;
    }

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        normalizeDefaults();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        normalizeDefaults();
        updatedAt = Instant.now();
    }

    private void normalizeDefaults() {
        if (status == null || status.isBlank()) {
            status = "ACTIVE";
        } else {
            status = status.trim().toUpperCase(Locale.ROOT);
        }
        if (currency == null || currency.isBlank()) {
            currency = "USD";
        } else {
            currency = currency.trim().toUpperCase(Locale.ROOT);
        }
        if (sortOrder == null) {
            sortOrder = 0;
        }
        if (code == null || code.isBlank()) {
            code = toCode(name);
        }
    }

    private String toCode(String value) {
        String source = value == null ? "template" : value;
        String normalized = source.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        return normalized.isBlank() ? "template" : normalized;
    }
}
