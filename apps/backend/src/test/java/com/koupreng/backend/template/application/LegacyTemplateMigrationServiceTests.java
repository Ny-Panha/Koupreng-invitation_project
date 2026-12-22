package com.koupreng.backend.template.application;

import com.fasterxml.jackson.databind.JsonNode;
import com.koupreng.backend.audit.application.AuditLogService;
import com.koupreng.backend.invitation.domain.EventType;
import com.koupreng.backend.template.api.dto.CreativeTemplateModels.*;
import com.koupreng.backend.template.domain.CreativeTemplateVersion;
import com.koupreng.backend.template.domain.InvitationTemplate;
import com.koupreng.backend.template.domain.TemplateCategory;
import com.koupreng.backend.template.infrastructure.persistence.CreativeTemplateAssetRepository;
import com.koupreng.backend.template.infrastructure.persistence.CreativeTemplatePresetRepository;
import com.koupreng.backend.template.infrastructure.persistence.CreativeTemplateVersionRepository;
import com.koupreng.backend.template.infrastructure.persistence.InvitationTemplateRepository;
import com.koupreng.backend.media.application.port.StorageService;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.shared.security.FileUploadValidator;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class LegacyTemplateMigrationServiceTests {

    @Test
    void migratesLegacyTemplateIdempotentlyWithoutTouchingActivePublicationOrDescription() {
        InvitationTemplateRepository templates = mock(InvitationTemplateRepository.class);
        LegacyTemplateMigrationService service = new LegacyTemplateMigrationService(templates);

        InvitationTemplate legacy = new InvitationTemplate();
        legacy.setId(22L);
        legacy.setCode("koupreng-demo-wedding");
        legacy.setName("Koupreng Demo Wedding");
        legacy.setCategory(TemplateCategory.LUXURY);
        legacy.setDescription("{\"primaryColor\":\"#926C34\",\"backgroundColor\":\"#FAF6EE\",\"fontKhmer\":\"Moul\",\"openingStyle\":\"floral-paper\",\"enabledSections\":[\"story\",\"schedule\",\"map\",\"rsvp\"],\"blessingMessage\":\"Thank you\"}");
        legacy.setPrimaryColor("#926C34");
        legacy.setBackgroundColor("#FAF6EE");
        legacy.setPremium(true);
        legacy.setPrice(new BigDecimal("19.99"));
        legacy.setCurrency("USD");
        legacy.setStatus("ACTIVE");
        legacy.setSupportedEventTypes(Set.of(EventType.WEDDING));
        legacy.setSupportedLanguages(Set.of("BOTH"));

        when(templates.findForUpdate(22L)).thenReturn(Optional.of(legacy));
        when(templates.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        boolean migratedFirst = service.ensureCreativeDraft(legacy);
        assertThat(migratedFirst).isTrue();
        assertThat(legacy.isCreative()).isTrue();
        assertThat(legacy.getCreativeDraftRevision()).isEqualTo(1L);
        assertThat(legacy.getCreativeActiveVersion()).isNull();
        assertThat(legacy.getStatus()).isEqualTo("ACTIVE");
        assertThat(legacy.getDescription()).contains("floral-paper");

        JsonNode parsed = CreativeTemplateContract.read(legacy.getCreativeDraftJson());
        CreativeTemplateContract.validate(parsed, true, (kind, url) -> true);
        assertThat(parsed.path("theme").path("font").asText()).isEqualTo("moul");
        assertThat(parsed.path("opening").path("style").asText()).isEqualTo("botanical-cinematic");
        assertThat(parsed.path("components")).hasSizeGreaterThanOrEqualTo(5);

        // Second call is idempotent no-op
        boolean migratedSecond = service.ensureCreativeDraft(legacy);
        assertThat(migratedSecond).isFalse();
        verify(templates, times(1)).saveAndFlush(any());
    }

    @Test
    void draftAndDuplicateCreateIsolatedDraftWithoutMutatingPublishedVersion() {
        InvitationTemplateRepository templates = mock(InvitationTemplateRepository.class);
        CreativeTemplateVersionRepository versions = mock(CreativeTemplateVersionRepository.class);
        CreativeTemplateLibrary library = mock(CreativeTemplateLibrary.class);
        AuditLogService audit = mock(AuditLogService.class);
        LegacyTemplateMigrationService migration = new LegacyTemplateMigrationService(templates);
        CreativeTemplateService service = new CreativeTemplateService(templates, versions, library, migration, audit);

        InvitationTemplate legacy = new InvitationTemplate();
        legacy.setId(4L);
        legacy.setCode("khmer-celestial");
        legacy.setName("Khmer Celestial");
        legacy.setCategory(TemplateCategory.TRADITIONAL);
        legacy.setDescription("Celestial Khmer silk motif");
        legacy.setPremium(false);
        legacy.setPrice(BigDecimal.ZERO);
        legacy.setCurrency("USD");
        legacy.setStatus("ACTIVE");
        legacy.setSupportedEventTypes(Set.of(EventType.WEDDING));
        legacy.setSupportedLanguages(Set.of("KH"));

        when(templates.findById(4L)).thenReturn(Optional.of(legacy));
        when(templates.findForUpdate(4L)).thenReturn(Optional.of(legacy));
        when(templates.findAllByCodeIgnoreCaseOrderByCreatedAtDesc("creative-khmer-celestial-copy")).thenReturn(List.of());
        when(templates.saveAndFlush(any())).thenAnswer(inv -> {
            InvitationTemplate saved = inv.getArgument(0);
            if (saved.getId() == null) saved.setId(99L);
            return saved;
        });

        Draft loaded = service.draft(4L);
        assertThat(loaded.template().getCode()).isEqualTo("khmer-celestial");
        assertThat(loaded.revision()).isEqualTo(1L);
        assertThat(loaded.activeVersionId()).isNull();
        assertThat(loaded.document()).containsEntry("nativeRenderer", "khmer-celestial");

        Draft copy = service.duplicate(4L, new Duplicate("Khmer Celestial Copy", null), null, null);
        assertThat(copy.template().getCode()).isEqualTo("creative-khmer-celestial-copy");
        assertThat(copy.template().getStatus()).isEqualTo("DRAFT");
        assertThat(copy.activeVersionId()).isNull();
        assertThat(copy.document()).containsEntry("nativeRenderer", "khmer-celestial");
        assertThat(legacy.getStatus()).isEqualTo("ACTIVE");
        assertThat(legacy.getCreativeActiveVersion()).isNull();
    }

    @Test
    void publishesNativeVisibilityWithoutExposingTheOldPrivateComposition() {
        var draft = CreativeTemplateContract.emptyDocument();
        draft.put("nativeRenderer", "khmer-celestial");
        draft.putObject("nativeVisibility").put("schedule", false).put("map", true);
        draft.withArray("components").addObject().put("id", "old-private-component");

        JsonNode published = CreativeTemplateContract.read(CreativeTemplateContract.publicationDocument(draft.toString()));
        CreativeTemplateContract.validate(published, true, (kind, url) -> true);
        assertThat(published.path("nativeRenderer").asText()).isEqualTo("khmer-celestial");
        assertThat(published.path("components")).isEmpty();
        assertThat(published.path("nativeVisibility").has("map")).isFalse();
        assertThat(published.path("nativeVisibility").path("schedule").asBoolean()).isFalse();
        assertThat(draft.path("components")).hasSize(1);
    }

    @Test
    void rebuildsAccidentalEnvelopeDraftIntoCleanNativeRendererDraftFor3dTemplates() {
        InvitationTemplateRepository templates = mock(InvitationTemplateRepository.class);
        LegacyTemplateMigrationService service = new LegacyTemplateMigrationService(templates);

        InvitationTemplate sunrise = new InvitationTemplate();
        sunrise.setId(16L);
        sunrise.setCode("angkor-sunrise-3d");
        sunrise.setName("Angkor Sunrise 3D");
        sunrise.setCategory(TemplateCategory.LUXURY);
        sunrise.setDescription("{\"primaryColor\":\"#B8860B\",\"secondaryColor\":\"#8A5A2B\",\"backgroundColor\":\"#FFF8EC\"}");
        sunrise.setThumbnailUrl("/templates/angkor-sunrise-3d/cover-preview.svg");
        sunrise.setStatus("ACTIVE");
        sunrise.setCreativeDraftJson("""
                {"schemaVersion":1,"rendererMode":"creative","theme":{"background":"#fff8ec","color":"#8a5a2b","accent":"#b8860b","font":"serif"},
                 "opening":{"enabled":true,"style":"envelope","label":"Open Invitation","artwork":"/creative-assets/essential-cover.webp"},
                 "components":[{"id":"cmp_1","type":"HERO_COVER","props":{"text":"Old"}}]}
                """);
        sunrise.setCreativeDraftName("Angkor Sunrise 3D");
        sunrise.setCreativeDraftRevision(1L);

        when(templates.findForUpdate(16L)).thenReturn(Optional.of(sunrise));
        when(templates.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        assertThat(service.ensureCreativeDraft(sunrise)).isTrue();
        JsonNode rebuilt = CreativeTemplateContract.read(sunrise.getCreativeDraftJson());
        assertThat(rebuilt.path("nativeRenderer").asText()).isEqualTo("angkor-sunrise-3d");
        assertThat(rebuilt.has("opening")).isFalse();
        assertThat(rebuilt.path("components")).isEmpty();
        assertThat(sunrise.getCreativeDraftRevision()).isEqualTo(2L);
        assertThat(sunrise.getCreativeActiveVersion()).isNull();

        // Second call is idempotent
        assertThat(service.ensureCreativeDraft(sunrise)).isFalse();
        verify(templates, times(1)).saveAndFlush(any());
    }

    @Test
    void migratesKhmerGrandHall3dDirectlyToNativeRendererDraftWithoutEnvelope() {
        InvitationTemplateRepository templates = mock(InvitationTemplateRepository.class);
        LegacyTemplateMigrationService service = new LegacyTemplateMigrationService(templates);

        InvitationTemplate grandHall = new InvitationTemplate();
        grandHall.setId(13L);
        grandHall.setCode("khmer-grand-hall-3d");
        grandHall.setName("Khmer Grand Hall 3D");
        grandHall.setCategory(TemplateCategory.LUXURY);
        grandHall.setDescription("{\"primaryColor\":\"#7A1E2B\",\"secondaryColor\":\"#D4AF37\",\"backgroundColor\":\"#FBF6EC\"}");
        grandHall.setThumbnailUrl("/templates/khmer-grand-hall-3d/cover-preview.svg");
        grandHall.setStatus("ACTIVE");

        when(templates.findForUpdate(13L)).thenReturn(Optional.of(grandHall));
        when(templates.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        assertThat(service.ensureCreativeDraft(grandHall)).isTrue();
        JsonNode doc = CreativeTemplateContract.read(grandHall.getCreativeDraftJson());
        CreativeTemplateContract.validate(doc, true, (kind, url) -> false);
        assertThat(doc.path("nativeRenderer").asText()).isEqualTo("khmer-grand-hall-3d");
        assertThat(doc.has("opening")).isFalse();
        assertThat(doc.path("components")).isEmpty();
    }

    @Test
    void metadataAllowsSafeTemplateCoverAndUnchangedExistingCoverButRejectsUnsafeUrls() {
        InvitationTemplateRepository templates = mock(InvitationTemplateRepository.class);
        CreativeTemplateVersionRepository versions = mock(CreativeTemplateVersionRepository.class);
        CreativeTemplateAssetRepository assetRepo = mock(CreativeTemplateAssetRepository.class);
        CreativeTemplatePresetRepository presetRepo = mock(CreativeTemplatePresetRepository.class);
        CreativeTemplateLibrary library = new CreativeTemplateLibrary(
                assetRepo, presetRepo, mock(FileUploadValidator.class), mock(StorageService.class));
        LegacyTemplateMigrationService migration = new LegacyTemplateMigrationService(templates);
        AuditLogService audit = mock(AuditLogService.class);
        CreativeTemplateService service = new CreativeTemplateService(templates, versions, library, migration, audit);

        InvitationTemplate sunrise = new InvitationTemplate();
        sunrise.setId(16L);
        sunrise.setCode("angkor-sunrise-3d");
        sunrise.setName("Angkor Sunrise 3D");
        sunrise.setCategory(TemplateCategory.LUXURY);
        sunrise.setDescription("{\"primaryColor\":\"#B8860B\"}");
        sunrise.setThumbnailUrl("/templates/angkor-sunrise-3d/cover-preview.svg");
        sunrise.setStatus("ACTIVE");
        sunrise.setCurrency("USD");
        sunrise.setPrice(BigDecimal.ZERO);
        sunrise.setSupportedEventTypes(Set.of(EventType.WEDDING));
        sunrise.setSupportedLanguages(Set.of("KH"));
        sunrise.setCreativeDraftJson("{\"schemaVersion\":1,\"rendererMode\":\"creative\",\"theme\":{\"background\":\"#fff8ec\",\"color\":\"#8a5a2b\",\"accent\":\"#b8860b\",\"font\":\"serif\"},\"nativeRenderer\":\"angkor-sunrise-3d\",\"components\":[]}");
        sunrise.setCreativeDraftName("Angkor Sunrise 3D");
        sunrise.setCreativeDraftRevision(1L);

        when(templates.findForUpdate(16L)).thenReturn(Optional.of(sunrise));
        when(templates.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));
        when(assetRepo.findByFileUrlInAndArchivedFalseAndCommercialUseTrueAndRedistributionTrue(any())).thenReturn(List.of());

        Draft ok = service.updateMetadata(16L, new UpdateMetadata(
                "Angkor Sunrise 3D", TemplateCategory.LUXURY, sunrise.getDescription(),
                "/templates/angkor-sunrise-3d/cover-preview.svg", false, BigDecimal.ZERO, "USD",
                "ACTIVE", Set.of(EventType.WEDDING), Set.of("KH"), true), null, null);
        assertThat(ok.template().getThumbnailUrl()).isEqualTo("/templates/angkor-sunrise-3d/cover-preview.svg");

        Draft okWebp = service.updateMetadata(16L, new UpdateMetadata(
                "Angkor Sunrise 3D", TemplateCategory.LUXURY, sunrise.getDescription(),
                "/templates/angkor-sunrise-3d/hero-angkor-dawn.webp", false, BigDecimal.ZERO, "USD",
                "ACTIVE", Set.of(EventType.WEDDING), Set.of("KH"), true), null, null);
        assertThat(okWebp.template().getThumbnailUrl()).isEqualTo("/templates/angkor-sunrise-3d/hero-angkor-dawn.webp");

        sunrise.setThumbnailUrl("/facebook/all/06-card/cover-card.jpg");
        Draft okUnchangedExisting = service.updateMetadata(16L, new UpdateMetadata(
                "Angkor Sunrise 3D", TemplateCategory.LUXURY, sunrise.getDescription(),
                null, false, BigDecimal.ZERO, "USD",
                "ACTIVE", Set.of(EventType.WEDDING), Set.of("KH"), true), null, null);
        assertThat(okUnchangedExisting.template().getThumbnailUrl()).isEqualTo("/facebook/all/06-card/cover-card.jpg");

        for (String bad : List.of(
                "/templates/../secret.webp",
                "/templates/angkor-sunrise-3d/cover..svg",
                "/templates/angkor-sunrise-3d/cover.svg?x=1",
                "/templates/angkor-sunrise-3d/cover.svg\n",
                "/creative-assets/missing-file.webp",
                "javascript:alert(1)",
                "https://evil.example/a.webp")) {
            assertThatThrownBy(() -> service.updateMetadata(16L, new UpdateMetadata(
                    "Angkor Sunrise 3D", TemplateCategory.LUXURY, sunrise.getDescription(),
                    bad, false, BigDecimal.ZERO, "USD",
                    "ACTIVE", Set.of(EventType.WEDDING), Set.of("KH"), true), null, null))
                    .isInstanceOfSatisfying(ApiException.class, error -> {
                        assertThat(error.getStatus()).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
                        assertThat(error.getCode()).isEqualTo("CREATIVE_ASSET_UNAVAILABLE");
                    });
        }
    }

    @Test
    void publishBlocksNativeTemplateIfDraftRendererDoesNotMatchCode() {
        InvitationTemplateRepository templates = mock(InvitationTemplateRepository.class);
        CreativeTemplateVersionRepository versions = mock(CreativeTemplateVersionRepository.class);
        CreativeTemplateLibrary library = mock(CreativeTemplateLibrary.class);
        LegacyTemplateMigrationService migration = new LegacyTemplateMigrationService(templates);
        AuditLogService audit = mock(AuditLogService.class);
        CreativeTemplateService service = new CreativeTemplateService(templates, versions, library, migration, audit);

        InvitationTemplate sunrise = new InvitationTemplate();
        sunrise.setId(16L);
        sunrise.setCode("angkor-sunrise-3d");
        sunrise.setName("Angkor Sunrise 3D");
        sunrise.setCreativeDraftName("Angkor Sunrise 3D");
        sunrise.setCreativeDraftRevision(2L);
        sunrise.setCreativeDraftJson("""
                {"schemaVersion":1,"rendererMode":"creative","theme":{"background":"#fff8ec","color":"#8a5a2b","accent":"#b8860b","font":"serif"},
                 "opening":{"enabled":true,"style":"envelope"},"components":[{"id":"cmp_1","type":"HERO_COVER","props":{"text":"Old"}}]}
                """);
        sunrise.setCreativeActiveVersion(new CreativeTemplateVersion(16L, 1, "v1", "{}"));

        when(templates.findForUpdate(16L)).thenReturn(Optional.of(sunrise));

        assertThatThrownBy(() -> service.publish(16L, new Publish(2L), null, null))
                .isInstanceOfSatisfying(ApiException.class, error -> {
                    assertThat(error.getStatus()).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
                    assertThat(error.getCode()).isEqualTo("CREATIVE_DOCUMENT_INVALID");
                });
        verify(versions, never()).save(any());
    }
}
