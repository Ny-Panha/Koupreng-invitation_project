package com.koupreng.backend.admin.api.dto;

import com.koupreng.backend.template.application.CreativeTemplateContract;

import com.koupreng.backend.template.domain.InvitationTemplate;
import com.koupreng.backend.template.domain.TemplateCategory;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Objects;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminTemplateResponse {

    private Long id;
    private String name;
    private String code;
    private boolean creative;
    private TemplateCategory category;
    private String description;
    private String thumbnailUrl;
    private String previewUrl;
    private BigDecimal price;
    private String currency;
    private boolean premium;
    private boolean featured;
    private String status;
    private Integer sortOrder;
    private Long activeVersionId;
    private Integer activeVersionNumber;
    private Instant publishedAt;
    private boolean hasUnpublishedDraft;
    private String primaryColor;
    private String secondaryColor;
    private String backgroundColor;
    private Instant createdAt;
    private Instant updatedAt;
    private java.util.List<String> supportedEventTypes;
    private java.util.List<String> supportedLanguages;

    public static AdminTemplateResponse from(InvitationTemplate template) {
        var active = template.getCreativeActiveVersion();
        boolean unpublishedChanges = template.isCreative() && (active == null
                || !Objects.equals(active.getDocumentJson(), CreativeTemplateContract.publicationDocument(template.getCreativeDraftJson()))
                || !Objects.equals(active.getName(), template.getCreativeDraftName()));
        return AdminTemplateResponse.builder()
                .id(template.getId())
                .name(template.getName())
                .code(template.getCode())
                .creative(template.isCreative())
                .category(template.getCategory())
                .description(template.getDescription())
                .thumbnailUrl(template.getThumbnailUrl())
                .previewUrl(template.getPreviewUrl())
                .price(template.getPrice())
                .currency(template.getCurrency())
                .premium(template.isPremium())
                .featured(template.isFeatured())
                .status(template.getStatus())
                .sortOrder(template.getSortOrder())
                .activeVersionId(active == null ? null : active.getId())
                .activeVersionNumber(active == null ? null : active.getVersionNumber())
                .publishedAt(active == null ? null : active.getPublishedAt())
                .hasUnpublishedDraft(unpublishedChanges)
                .primaryColor(template.getPrimaryColor())
                .secondaryColor(template.getSecondaryColor())
                .backgroundColor(template.getBackgroundColor())
                .createdAt(template.getCreatedAt())
                .updatedAt(template.getUpdatedAt())
                .supportedEventTypes(template.getSupportedEventTypes().stream().map(Enum::name).sorted().toList())
                .supportedLanguages(template.getSupportedLanguages().stream().sorted().toList())
                .build();
    }
}
