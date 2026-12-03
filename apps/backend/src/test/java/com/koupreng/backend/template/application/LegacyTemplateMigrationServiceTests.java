package com.koupreng.backend.template.application;

import com.fasterxml.jackson.databind.JsonNode;
import com.koupreng.backend.audit.application.AuditLogService;
import com.koupreng.backend.invitation.domain.EventType;
import com.koupreng.backend.template.api.dto.CreativeTemplateModels.*;
import com.koupreng.backend.template.domain.CreativeTemplateVersion;
import com.koupreng.backend.template.domain.InvitationTemplate;
import com.koupreng.backend.template.domain.TemplateCategory;
import com.koupreng.backend.template.infrastructure.persistence.CreativeTemplateVersionRepository;
import com.koupreng.backend.template.infrastructure.persistence.InvitationTemplateRepository;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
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
}
