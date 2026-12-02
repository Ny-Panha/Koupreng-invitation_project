package com.koupreng.backend.admin.api.dto;

import com.koupreng.backend.template.domain.InvitationTemplate;
import com.koupreng.backend.template.domain.TemplateCategory;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;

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
    private String status;
    private Integer sortOrder;
    private String primaryColor;
    private String secondaryColor;
    private String backgroundColor;
    private Instant createdAt;
    private Instant updatedAt;
    private java.util.List<String> supportedEventTypes;
    private java.util.List<String> supportedLanguages;

    public static AdminTemplateResponse from(InvitationTemplate template) {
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
                .status(template.getStatus())
                .sortOrder(template.getSortOrder())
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
