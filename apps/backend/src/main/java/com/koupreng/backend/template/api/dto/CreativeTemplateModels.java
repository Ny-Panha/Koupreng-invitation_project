package com.koupreng.backend.template.api.dto;

import com.koupreng.backend.admin.api.dto.AdminTemplateResponse;
import com.koupreng.backend.invitation.domain.EventType;
import com.koupreng.backend.template.domain.CreativeTemplateAsset;
import com.koupreng.backend.template.domain.CreativeTemplatePreset;
import com.koupreng.backend.template.domain.TemplateCategory;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;
import java.util.Set;

public final class CreativeTemplateModels {
    private CreativeTemplateModels() { }

    public record Create(
            @NotBlank @Size(max = 255) String name,
            @NotBlank @Size(max = 100) @Pattern(regexp = "[a-z][a-z0-9]*(?:-[a-z0-9]+)*") String code,
            @NotNull TemplateCategory category,
            @Size(max = 1400) String description,
            @Size(max = 1000) String thumbnailUrl,
            boolean premium,
            @Digits(integer = 8, fraction = 2) @PositiveOrZero BigDecimal price,
            @NotBlank @Pattern(regexp = "USD|KHR") String currency,
            @NotEmpty @Size(max = 6) Set<@NotNull EventType> supportedEventTypes,
            @NotEmpty @Size(max = 3) Set<@NotNull @Pattern(regexp = "KH|EN|BOTH") String> supportedLanguages,
            Map<String, Object> document
    ) { }

    public record SaveDraft(@NotNull @PositiveOrZero Long revision, @NotBlank @Size(max = 255) String name, @NotNull Map<String, Object> document) { }
    public record Publish(@NotNull @PositiveOrZero Long revision) { }
    public record Duplicate(@Size(max = 255) String name, @Size(max = 100) @Pattern(regexp = "[a-z][a-z0-9]*(?:-[a-z0-9]+)*") String code) { }
    public record UpdateMetadata(
            @NotBlank @Size(max = 255) String name,
            @NotNull TemplateCategory category,
            @Size(max = 1400) String description,
            @Size(max = 1000) String thumbnailUrl,
            boolean premium,
            @Digits(integer = 8, fraction = 2) @PositiveOrZero BigDecimal price,
            @NotBlank @Pattern(regexp = "USD|KHR") String currency,
            @Pattern(regexp = "DRAFT|ACTIVE|INACTIVE") String status,
            @NotEmpty @Size(max = 6) Set<@NotNull EventType> supportedEventTypes,
            @NotEmpty @Size(max = 3) Set<@NotNull @Pattern(regexp = "KH|EN|BOTH") String> supportedLanguages,
            Boolean featured
    ) { }
    public record Validation(boolean valid, java.util.List<String> warnings) { }
    public record Draft(AdminTemplateResponse template, long revision, String draftName, Map<String, Object> document, Long activeVersionId) { }
    public record Version(Long id, int number, String name, Instant publishedAt) { }

    public record AssetInput(
            @NotBlank @Size(max = 180) String name,
            @Size(max = 80) String collection,
            @Size(max = 255) String tags,
            @NotBlank @Size(max = 500) String source,
            @NotBlank @Size(max = 180) String author,
            @NotBlank @Size(max = 180) String license,
            @Size(max = 500) String attribution,
            @AssertTrue boolean commercialUse,
            @AssertTrue boolean redistribution
    ) { }

    public record AssetUpdate(
            @NotBlank @Size(max = 180) String name,
            @Size(max = 80) String collection,
            @Size(max = 255) String tags,
            boolean favorite,
            boolean archived
    ) { }

    public record Asset(Long id, String name, String kind, String mimeType, long size, String url, String collection, String tags,
                        String source, String author, String license, String attribution, boolean commercialUse, boolean redistribution,
                        boolean favorite, Instant createdAt) {
        public static Asset from(CreativeTemplateAsset asset) {
            return new Asset(asset.getId(), asset.getName(), asset.getKind(), asset.getMimeType(), asset.getFileSize(),
                    asset.getFileUrl(), asset.getCollection(), asset.getTags(), asset.getSource(), asset.getAuthor(),
                    asset.getLicense(), asset.getAttribution(), asset.isCommercialUse(), asset.isRedistribution(), asset.isFavorite(), asset.getCreatedAt());
        }
    }

    public record SavePreset(@NotBlank @Size(max = 120) String name, @NotBlank @Size(max = 80) String category,
                             @Size(max = 500) String description, @NotNull Map<String, Object> component) { }

    public record PresetStatus(boolean favorite, boolean archived) { }

    public record Preset(Long id, String name, String category, String description, String componentJson, boolean favorite, Instant createdAt) {
        public static Preset from(CreativeTemplatePreset preset) {
            return new Preset(preset.getId(), preset.getName(), preset.getCategory(), preset.getDescription(),
                    preset.getComponentJson(), preset.isFavorite(), preset.getCreatedAt());
        }
    }
}
