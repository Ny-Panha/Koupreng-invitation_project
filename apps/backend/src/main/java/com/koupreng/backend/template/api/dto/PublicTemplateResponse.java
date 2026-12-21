package com.koupreng.backend.template.api.dto;

import com.koupreng.backend.template.domain.InvitationTemplate;
import com.koupreng.backend.template.domain.TemplateCategory;
import com.koupreng.backend.payment.application.TemplateCheckoutPolicy;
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
public class PublicTemplateResponse {

    private Long id;
    private String code;
    private String slug;
    private String name;
    private Long creativeVersionId;
    private Integer creativeVersionNumber;
    private String creativeDocument;
    private TemplateCategory category;
    private String description;
    private String thumbnailUrl;
    private String previewUrl;
    private boolean premium;
    private boolean featured;
    private Integer sortOrder;
    private Instant publishedAt;
    private BigDecimal price;
    private String currency;
    private String status;
    private String primaryColor;
    private String secondaryColor;
    private String backgroundColor;
    private boolean checkoutEligible;
    private BigDecimal checkoutAmount;
    private String checkoutCurrency;
    private String checkoutPolicy;
    private java.util.List<String> supportedEventTypes;
    private java.util.List<String> supportedLanguages;

    public static PublicTemplateResponse from(InvitationTemplate template) {
        return from(template, false);
    }

    public static PublicTemplateResponse from(InvitationTemplate template, boolean hostedEnabled) {
        var offer = TemplateCheckoutPolicy.offer(template, hostedEnabled);
        var version = template.getCreativeActiveVersion();
        return PublicTemplateResponse.builder()
                .id(template.getId())
                .code(template.getCode())
                .slug(template.getCode())
                .name(template.getName())
                .creativeVersionId(version == null ? null : version.getId())
                .creativeVersionNumber(version == null ? null : version.getVersionNumber())
                .creativeDocument(version == null ? null : version.getDocumentJson())
                .category(template.getCategory())
                .description(template.getDescription())
                .thumbnailUrl(template.getThumbnailUrl())
                .previewUrl(template.getPreviewUrl())
                .premium(template.isPremium())
                .featured(template.isFeatured())
                .sortOrder(template.getSortOrder())
                .publishedAt(version != null ? version.getPublishedAt() : template.getUpdatedAt())
                .price(template.getPrice())
                .currency(template.getCurrency())
                .status(template.getStatus())
                .primaryColor(template.getPrimaryColor())
                .secondaryColor(template.getSecondaryColor())
                .backgroundColor(template.getBackgroundColor())
                .checkoutEligible(offer.eligible())
                .checkoutAmount(offer.amount())
                .checkoutCurrency(offer.currency())
                .checkoutPolicy(offer.policy())
                .supportedEventTypes(template.getSupportedEventTypes().stream().map(Enum::name).sorted().toList())
                .supportedLanguages(template.getSupportedLanguages().stream().sorted().toList())
                .build();
    }
}
