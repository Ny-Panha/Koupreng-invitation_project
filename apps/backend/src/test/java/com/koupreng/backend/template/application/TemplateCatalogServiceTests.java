package com.koupreng.backend.template.application;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.invitation.domain.EventType;
import com.koupreng.backend.template.api.dto.PublicTemplateBrowseResponse;
import com.koupreng.backend.template.api.dto.PublicTemplateResponse;
import com.koupreng.backend.template.api.dto.TemplateResponse;
import com.koupreng.backend.template.domain.CreativeTemplateVersion;
import com.koupreng.backend.template.domain.InvitationTemplate;
import com.koupreng.backend.template.domain.TemplateCategory;
import com.koupreng.backend.template.infrastructure.persistence.InvitationTemplateRepository;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class TemplateCatalogServiceTests {

    private static final String ACTIVE = "ACTIVE";

    @Test
    void listActiveTemplatesUsesCatalogOrderingAndMapsPublicContract() {
        InvitationTemplateRepository repository = mock(InvitationTemplateRepository.class);
        InvitationTemplate template = template(7L, "royal-khmer", true);
        when(repository.findAllByStatusIgnoreCaseOrderBySortOrderAscCreatedAtDesc(ACTIVE))
                .thenReturn(List.of(template));

        List<PublicTemplateResponse> result = new TemplateCatalogService(repository).listActiveTemplates();

        assertEquals(1, result.size());
        assertEquals(7L, result.getFirst().getId());
        assertEquals("royal-khmer", result.getFirst().getCode());
        assertEquals("royal-khmer", result.getFirst().getSlug());
        assertEquals(TemplateCategory.TRADITIONAL, result.getFirst().getCategory());
        assertEquals(new BigDecimal("25.00"), result.getFirst().getPrice());
        assertEquals("#8B1E2D", result.getFirst().getPrimaryColor());
        assertEquals("#D4AF37", result.getFirst().getSecondaryColor());
        assertEquals("#FFFDF7", result.getFirst().getBackgroundColor());
        verify(repository).findAllByStatusIgnoreCaseOrderBySortOrderAscCreatedAtDesc(ACTIVE);
    }

    @Test
    void getActiveTemplateRejectsMissingOrInactiveTemplate() {
        InvitationTemplateRepository repository = mock(InvitationTemplateRepository.class);
        when(repository.findByIdAndStatusIgnoreCase(99L, ACTIVE)).thenReturn(Optional.empty());

        ApiException exception = assertThrows(
                ApiException.class,
                () -> new TemplateCatalogService(repository).getActiveTemplate(99L)
        );

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatus());
        assertEquals("RESOURCE_NOT_FOUND", exception.getCode());
        assertEquals("Template not found", exception.getMessage());
    }

    @Test
    void getActiveTemplateByCodeUsesCaseInsensitiveActiveLookup() {
        InvitationTemplateRepository repository = mock(InvitationTemplateRepository.class);
        InvitationTemplate template = template(8L, "garden", false);
        when(repository.findByCodeIgnoreCaseAndStatusIgnoreCase("GARDEN", ACTIVE))
                .thenReturn(Optional.of(template));

        PublicTemplateResponse result = new TemplateCatalogService(repository)
                .getActiveTemplateByCode("GARDEN");

        assertEquals(8L, result.getId());
        assertEquals("garden", result.getSlug());
        verify(repository).findByCodeIgnoreCaseAndStatusIgnoreCase("GARDEN", ACTIVE);
    }

    @Test
    void internalListPreservesLegacyTemplateResponseShape() {
        InvitationTemplateRepository repository = mock(InvitationTemplateRepository.class);
        InvitationTemplate template = template(9L, "minimal", false);
        when(repository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(template));

        List<TemplateResponse> result = new TemplateCatalogService(repository).list();

        assertEquals(1, result.size());
        assertEquals("TRADITIONAL", result.getFirst().getCategory());
        assertEquals(ACTIVE, result.getFirst().getStatus());
        assertEquals(template.getCreatedAt(), result.getFirst().getCreatedAt());
    }

    @Test
    void listActiveTemplatesExcludesRetiredTemplates() {
        InvitationTemplateRepository repository = mock(InvitationTemplateRepository.class);
        InvitationTemplate garden = template(2L, "garden-royal-khmer-wedding", false);
        InvitationTemplate lotus = template(13L, "khmer-royal-lotus", false);
        InvitationTemplate byNameOnly = template(99L, "legacy-custom", false);
        byNameOnly.setName("Garden Royal Khmer Wedding");
        InvitationTemplate active = template(4L, "khmer-celestial", false);
        when(repository.findAllByStatusIgnoreCaseOrderBySortOrderAscCreatedAtDesc(ACTIVE))
                .thenReturn(List.of(garden, lotus, byNameOnly, active));

        List<PublicTemplateResponse> result = new TemplateCatalogService(repository).listActiveTemplates();

        assertEquals(1, result.size());
        assertEquals("khmer-celestial", result.getFirst().getCode());
    }

    @Test
    void getActiveTemplateByCodeRejectsRetiredTemplates() {
        InvitationTemplateRepository repository = mock(InvitationTemplateRepository.class);

        assertThrows(ApiException.class, () ->
                new TemplateCatalogService(repository).getActiveTemplateByCode("garden-royal-khmer-wedding"));
        assertThrows(ApiException.class, () ->
                new TemplateCatalogService(repository).getActiveTemplateByCode("khmer-royal-lotus"));
        assertThrows(ApiException.class, () ->
                new TemplateCatalogService(repository).getActiveTemplateByCode("Garden Royal Khmer Wedding"));
    }

    @Test
    void getActiveTemplateByIdRejectsRetiredTemplates() {
        InvitationTemplateRepository repository = mock(InvitationTemplateRepository.class);
        InvitationTemplate garden = template(2L, "garden-royal-khmer-wedding", false);
        when(repository.findByIdAndStatusIgnoreCase(2L, ACTIVE)).thenReturn(java.util.Optional.of(garden));

        assertThrows(ApiException.class, () ->
                new TemplateCatalogService(repository).getActiveTemplate(2L));
    }

    @Test
    void excludesUnpublishedCreativeTemplatesWithoutActiveVersion() {
        InvitationTemplateRepository repository = mock(InvitationTemplateRepository.class);
        InvitationTemplate unpublishedCreative = template(21L, "creative-draft-only", false);
        unpublishedCreative.setCreativeActiveVersion(null);
        InvitationTemplate publishedCreative = template(22L, "creative-published-silk", false);
        CreativeTemplateVersion v1 = new CreativeTemplateVersion(22L, 2, "Creative Published Silk", "{}");
        publishedCreative.setCreativeActiveVersion(v1);
        publishedCreative.setFeatured(true);

        when(repository.findAllByStatusIgnoreCaseOrderBySortOrderAscCreatedAtDesc(ACTIVE))
                .thenReturn(List.of(unpublishedCreative, publishedCreative));
        when(repository.findByIdAndStatusIgnoreCase(21L, ACTIVE))
                .thenReturn(Optional.of(unpublishedCreative));

        CatalogCacheService cache = new CatalogCacheService();
        TemplateCatalogService service = new TemplateCatalogService(repository, cache);
        List<PublicTemplateResponse> active = service.listActiveTemplates();

        assertEquals(1, active.size());
        assertEquals("creative-published-silk", active.getFirst().getCode());
        assertEquals(true, active.getFirst().isFeatured());
        assertEquals(2, active.getFirst().getCreativeVersionNumber());
        assertThrows(ApiException.class, () -> service.getActiveTemplate(21L));
    }

    @Test
    void browseFiltersByQueryTierLanguageFeaturedSortsAndPaginatesWithCatalogVersion() {
        InvitationTemplateRepository repository = mock(InvitationTemplateRepository.class);
        InvitationTemplate silk = template(1L, "silk-heritage", false);
        silk.setName("Silk Heritage");
        silk.setPrice(BigDecimal.ZERO);
        silk.setFeatured(true);
        silk.setSortOrder(1);
        silk.setSupportedLanguages(Set.of("BOTH"));

        InvitationTemplate gold = template(2L, "gold-premium", true);
        gold.setName("Gold Premium");
        gold.setCategory(TemplateCategory.MODERN);
        gold.setFeatured(false);
        gold.setSortOrder(2);
        gold.setSupportedLanguages(Set.of("EN"));

        when(repository.findAllByStatusIgnoreCaseOrderBySortOrderAscCreatedAtDesc(ACTIVE))
                .thenReturn(List.of(silk, gold));

        CatalogCacheService cache = new CatalogCacheService();
        long initialVersion = cache.currentVersion();
        long bumpedVersion = cache.invalidateAfterCommit();
        assertEquals(initialVersion + 1L, bumpedVersion);

        TemplateCatalogService service = new TemplateCatalogService(repository, cache);
        PublicTemplateBrowseResponse khFeatured = service.browseActiveTemplates(
                null, "ALL", "FREE", "KH", true, "curated", 0, 10);

        assertEquals(1, khFeatured.items().size());
        assertEquals("silk-heritage", khFeatured.items().getFirst().getCode());
        assertEquals(2L, khFeatured.stats().total());
        assertEquals(1L, khFeatured.stats().free());
        assertEquals(1L, khFeatured.stats().premium());
        assertEquals(1L, khFeatured.stats().featured());
        assertEquals(bumpedVersion, khFeatured.catalogVersion());

        PublicTemplateBrowseResponse paged = service.browseActiveTemplates(
                null, "ALL", "ALL", "ALL", null, "name-desc", 1, 1);
        assertEquals(2L, paged.total());
        assertEquals(2, paged.totalPages());
        assertEquals(1, paged.items().size());
        assertEquals("gold-premium", paged.items().getFirst().getCode());
    }

    @Test
    void browseFiltersByEventTypeAndRanksDedicatedTemplatesFirst() {
        InvitationTemplateRepository repository = mock(InvitationTemplateRepository.class);
        InvitationTemplate wedding = template(1L, "silk-heritage", false);
        wedding.setSupportedEventTypes(Set.of(EventType.WEDDING));

        InvitationTemplate generic = template(2L, "event-essential", false);
        generic.setSupportedEventTypes(Set.of(EventType.values()));

        InvitationTemplate housewarming = template(3L, "housewarming-golden-residence", false);
        housewarming.setSupportedEventTypes(Set.of(EventType.HOUSEWARMING));

        when(repository.findAllByStatusIgnoreCaseOrderBySortOrderAscCreatedAtDesc(ACTIVE))
                .thenReturn(List.of(wedding, generic, housewarming));

        TemplateCatalogService service = new TemplateCatalogService(repository, new CatalogCacheService());
        PublicTemplateBrowseResponse res = service.browseActiveTemplates(
                null, "HOUSEWARMING", "ALL", "ALL", "ALL", null, "curated", 0, 10);

        assertEquals(List.of("housewarming-golden-residence", "event-essential"),
                res.items().stream().map(PublicTemplateResponse::getCode).toList());
    }

    private InvitationTemplate template(Long id, String code, boolean premium) {
        InvitationTemplate template = new InvitationTemplate();
        template.setId(id);
        template.setCode(code);
        template.setName("Royal Khmer");
        template.setCategory(TemplateCategory.TRADITIONAL);
        template.setDescription("Traditional invitation");
        template.setThumbnailUrl("https://cdn.example/template.jpg");
        template.setPreviewUrl("https://preview.example/" + code);
        template.setPremium(premium);
        template.setPrice(new BigDecimal("25.00"));
        template.setCurrency("USD");
        template.setStatus(ACTIVE);
        template.setPrimaryColor("#8B1E2D");
        template.setSecondaryColor("#D4AF37");
        template.setBackgroundColor("#FFFDF7");
        template.setCreatedAt(Instant.parse("2026-01-01T00:00:00Z"));
        return template;
    }
}
