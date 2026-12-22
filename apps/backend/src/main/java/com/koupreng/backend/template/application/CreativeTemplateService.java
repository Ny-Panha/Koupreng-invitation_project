package com.koupreng.backend.template.application;

import com.fasterxml.jackson.databind.JsonNode;
import com.koupreng.backend.audit.application.AuditLogService;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.template.api.dto.CreativeTemplateModels.*;
import com.koupreng.backend.template.domain.CreativeTemplateVersion;
import com.koupreng.backend.template.domain.InvitationTemplate;
import com.koupreng.backend.template.infrastructure.persistence.CreativeTemplateVersionRepository;
import com.koupreng.backend.template.infrastructure.persistence.InvitationTemplateRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class CreativeTemplateService {
    private static final String DEFAULT_THUMBNAIL = "/creative-assets/essential-cover.webp";
    private final InvitationTemplateRepository templates;
    private final CreativeTemplateVersionRepository versions;
    private final CreativeTemplateLibrary library;
    private final LegacyTemplateMigrationService legacyMigration;
    private final AuditLogService audit;
    private final CatalogCacheService catalogCacheService;

    @org.springframework.beans.factory.annotation.Autowired
    public CreativeTemplateService(
            InvitationTemplateRepository templates,
            CreativeTemplateVersionRepository versions,
            CreativeTemplateLibrary library,
            LegacyTemplateMigrationService legacyMigration,
            AuditLogService audit,
            @org.springframework.beans.factory.annotation.Autowired(required = false) CatalogCacheService catalogCacheService
    ) {
        this.templates = templates;
        this.versions = versions;
        this.library = library;
        this.legacyMigration = legacyMigration;
        this.audit = audit;
        this.catalogCacheService = catalogCacheService;
    }

    public CreativeTemplateService(
            InvitationTemplateRepository templates,
            CreativeTemplateVersionRepository versions,
            CreativeTemplateLibrary library,
            LegacyTemplateMigrationService legacyMigration,
            AuditLogService audit
    ) {
        this(templates, versions, library, legacyMigration, audit, null);
    }

    @Transactional
    public Draft create(Create input, Authentication actor, HttpServletRequest request) {
        String code = input.code().startsWith("creative-") ? input.code() : "creative-" + input.code();
        if (!templates.findAllByCodeIgnoreCaseOrderByCreatedAtDesc(code).isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, "This template code is already in use");
        }
        if (input.premium() && (input.price() == null || input.price().signum() <= 0)
                || !input.premium() && input.price() != null && input.price().signum() != 0
                || "KHR".equals(input.currency()) && input.price() != null && input.price().stripTrailingZeros().scale() > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Enter a valid catalog price for the selected tier and currency");
        }
        JsonNode document = input.document() == null ? CreativeTemplateContract.emptyDocument() : CreativeTemplateContract.fromWire(input.document());
        validateDocument(document, input.premium(), false);
        String thumbnail = input.thumbnailUrl() == null || input.thumbnailUrl().isBlank() ? DEFAULT_THUMBNAIL : input.thumbnailUrl();
        library.verifyReferences(Set.of(new CreativeTemplateLibrary.Reference("image", thumbnail)));
        var template = new InvitationTemplate();
        template.setCode(code);
        template.setName(input.name().strip());
        template.setCreativeDraftName(template.getName());
        template.setCreativeDraftJson(document.toString());
        template.setCategory(input.category());
        template.setDescription(input.description());
        template.setThumbnailUrl(thumbnail);
        template.setSupportedEventTypes(new HashSet<>(input.supportedEventTypes()));
        template.setSupportedLanguages(new HashSet<>(input.supportedLanguages()));
        template.setPremium(input.premium());
        template.setPrice(input.price() == null ? BigDecimal.ZERO : input.price());
        template.setCurrency(input.currency());
        template.setStatus("DRAFT");
        templates.saveAndFlush(template);
        log(actor, request, template, "CREATIVE_TEMPLATE_CREATED", Map.of());
        return response(template);
    }

    @Transactional
    public Draft draft(Long id) {
        return draft(id, org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication(), null);
    }

    @Transactional
    public Draft draft(Long id, Authentication actor, HttpServletRequest request) {
        var template = requireExists(templates.findById(id).orElse(null));
        if (legacyMigration.ensureCreativeDraft(template) && actor != null) {
            log(actor, request, template, "CREATIVE_TEMPLATE_MIGRATED", Map.of("code", template.getCode()));
        }
        return response(template);
    }

    @Transactional
    public Draft duplicate(Long id, Duplicate input, Authentication actor, HttpServletRequest request) {
        var source = requireExists(templates.findById(id).orElse(null));
        legacyMigration.ensureCreativeDraft(source);
        String rawName = input != null && input.name() != null && !input.name().isBlank()
                ? input.name().strip()
                : source.getName() + " (Copy)";
        String requestedCode = input != null && input.code() != null && !input.code().isBlank()
                ? (input.code().startsWith("creative-") ? input.code() : "creative-" + input.code())
                : uniqueCopyCode(source.getCode());
        if (!templates.findAllByCodeIgnoreCaseOrderByCreatedAtDesc(requestedCode).isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, "This template code is already in use");
        }

        var copy = new InvitationTemplate();
        copy.setCode(requestedCode);
        copy.setName(rawName);
        copy.setCreativeDraftName(rawName);
        copy.setCreativeDraftJson(source.getCreativeDraftJson());
        copy.setCreativeDraftRevision(1L);
        copy.setCategory(source.getCategory());
        copy.setDescription(source.getDescription());
        copy.setThumbnailUrl(source.getThumbnailUrl());
        copy.setSupportedEventTypes(new HashSet<>(source.getSupportedEventTypes()));
        copy.setSupportedLanguages(new HashSet<>(source.getSupportedLanguages()));
        copy.setPremium(source.isPremium());
        copy.setPrice(source.getPrice());
        copy.setCurrency(source.getCurrency());
        copy.setPrimaryColor(source.getPrimaryColor());
        copy.setSecondaryColor(source.getSecondaryColor());
        copy.setBackgroundColor(source.getBackgroundColor());
        copy.setStatus("DRAFT");
        templates.saveAndFlush(copy);
        log(actor, request, copy, "CREATIVE_TEMPLATE_DUPLICATED", Map.of("sourceTemplateId", id));
        return response(copy);
    }

    @Transactional
    public Draft updateMetadata(Long id, UpdateMetadata input, Authentication actor, HttpServletRequest request) {
        var template = requireExists(templates.findForUpdate(id).orElse(null));
        legacyMigration.ensureCreativeDraft(template);
        boolean keepingPlanOnlyAccess = template.isPremium() && template.getPrice() != null
                && template.getPrice().signum() == 0 && input.price() != null && input.price().signum() == 0;
        if (input.premium() && !keepingPlanOnlyAccess && (input.price() == null || input.price().signum() <= 0)
                || !input.premium() && input.price() != null && input.price().signum() != 0
                || "KHR".equals(input.currency()) && input.price() != null && input.price().stripTrailingZeros().scale() > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Enter a valid catalog price for the selected tier and currency");
        }
        String thumbnail = input.thumbnailUrl() == null || input.thumbnailUrl().isBlank()
                ? (template.getThumbnailUrl() != null ? template.getThumbnailUrl() : DEFAULT_THUMBNAIL)
                : input.thumbnailUrl();
        library.verifyThumbnailReference(thumbnail, template.getThumbnailUrl());

        JsonNode document = CreativeTemplateContract.read(template.getCreativeDraftJson());
        validateDocument(document, input.premium(), false);

        template.setName(input.name().strip());
        template.setCreativeDraftName(template.getName());
        template.setCategory(input.category());
        template.setDescription(input.description());
        template.setThumbnailUrl(thumbnail);
        template.setPremium(input.premium());
        template.setPrice(input.price() == null ? BigDecimal.ZERO : input.price());
        template.setCurrency(input.currency());
        if (input.status() != null && !input.status().isBlank()) {
            template.setStatus(input.status());
        }
        template.setSupportedEventTypes(new HashSet<>(input.supportedEventTypes()));
        template.setSupportedLanguages(new HashSet<>(input.supportedLanguages()));
        if (input.featured() != null) {
            template.setFeatured(input.featured());
        }
        advanceRevision(template);
        templates.saveAndFlush(template);
        invalidateCatalogCache();
        log(actor, request, template, "CREATIVE_TEMPLATE_METADATA_UPDATED", Map.of("status", template.getStatus()));
        return response(template);
    }

    @Transactional
    public int migrateAllLegacy() {
        return legacyMigration.migrateAllLegacyTemplates();
    }

    @Transactional
    public Draft save(Long id, SaveDraft input) {
        var template = lock(id, input.revision());
        var candidate = CreativeTemplateContract.fromWire(input.document());
        verifyRenderer(template, candidate);
        validateDocument(candidate, template.isPremium(), false);
        String document = candidate.toString();
        String name = input.name().strip();
        if (!document.equals(template.getCreativeDraftJson()) || !name.equals(template.getCreativeDraftName())) {
            template.setCreativeDraftJson(document);
            template.setCreativeDraftName(name);
            advanceRevision(template);
        }
        return response(template);
    }

    @Transactional(readOnly = true)
    public Validation validate(Long id, SaveDraft input) {
        var template = require(templates.findById(id).orElse(null));
        checkRevision(template, input.revision());
        var document = CreativeTemplateContract.fromWire(input.document());
        verifyRenderer(template, document);
        validateDocument(document, template.isPremium(), true);
        return new Validation(true, template.getThumbnailUrl() == null || DEFAULT_THUMBNAIL.equals(template.getThumbnailUrl())
                ? List.of("MISSING_THUMBNAIL") : List.of());
    }

    @Transactional
    public Draft publish(Long id, Publish input, Authentication actor, HttpServletRequest request) {
        var template = lock(id, input.revision());
        String publishedJson = CreativeTemplateContract.publicationDocument(template.getCreativeDraftJson());
        var document = CreativeTemplateContract.read(publishedJson);
        if (CreativeTemplateContract.hasNativeRenderer(template.getCode())
                && !template.getCode().equals(document.path("nativeRenderer").asText())) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "CREATIVE_DOCUMENT_INVALID",
                    "Native templates must publish with their assigned renderer.",
                    Map.of("path", "nativeRenderer"));
        }
        validateDocument(document, template.isPremium(), true);
        var active = template.getCreativeActiveVersion();
        if (active != null && active.getDocumentJson().equals(publishedJson)
                && active.getName().equals(template.getCreativeDraftName()) && "ACTIVE".equals(template.getStatus())) {
            invalidateCatalogCache();
            return response(template);
        }
        int number = versions.findFirstByTemplateIdOrderByVersionNumberDesc(id)
                .map(version -> version.getVersionNumber() + 1).orElse(1);
        var version = versions.save(new CreativeTemplateVersion(id, number, template.getCreativeDraftName(), publishedJson));
        activate(template, version);
        invalidateCatalogCache();
        log(actor, request, template, "CREATIVE_TEMPLATE_PUBLISHED", Map.of("version", number));
        return response(template);
    }

    @Transactional
    public List<Version> history(Long id) {
        var template = requireExists(templates.findById(id).orElse(null));
        if (!template.isCreative()) {
            legacyMigration.ensureCreativeDraft(template);
        }
        return versions.findByTemplateIdOrderByVersionNumberDesc(id).stream()
                .map(version -> new Version(version.getId(), version.getVersionNumber(), version.getName(), version.getPublishedAt())).toList();
    }

    @Transactional
    public Draft restore(Long id, Long versionId, Publish input, boolean activate, Authentication actor, HttpServletRequest request) {
        var template = lock(id, input.revision());
        var version = versions.findByIdAndTemplateId(versionId, id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Template version not found"));
        if (activate) {
            activate(template, version);
            invalidateCatalogCache();
            log(actor, request, template, "CREATIVE_TEMPLATE_ROLLED_BACK", Map.of("version", version.getVersionNumber()));
        } else {
            template.setCreativeDraftName(version.getName());
            template.setCreativeDraftJson(version.getDocumentJson());
            advanceRevision(template);
            log(actor, request, template, "CREATIVE_DRAFT_RESTORED", Map.of("version", version.getVersionNumber()));
        }
        return response(template);
    }

    private void validateDocument(JsonNode document, boolean premium, boolean publishing) {
        Set<CreativeTemplateLibrary.Reference> refs = new HashSet<>();
        CreativeTemplateContract.validate(document, publishing, (kind, url) -> {
            refs.add(new CreativeTemplateLibrary.Reference(kind, url));
            return true;
        });
        library.verifyReferences(refs);
        if (!premium && document.path("host").isObject()) {
            for (JsonNode permission : document.path("host")) {
                if (permission.asBoolean()) {
                    throw new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "Free templates use Simple Mode");
                }
            }
        }
    }

    private static void verifyRenderer(InvitationTemplate template, JsonNode candidate) {
        JsonNode previous = CreativeTemplateContract.read(template.getCreativeDraftJson()).path("nativeRenderer");
        if (!previous.equals(candidate.path("nativeRenderer"))) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "The invitation renderer is fixed for this template.");
        }
    }

    private void activate(InvitationTemplate template, CreativeTemplateVersion version) {
        template.setCreativeActiveVersion(version);
        template.setName(version.getName());
        template.setStatus("ACTIVE");
        JsonNode theme = CreativeTemplateContract.read(version.getDocumentJson()).path("theme");
        template.setPrimaryColor(theme.path("accent").asText(null));
        template.setSecondaryColor(theme.path("color").asText(null));
        template.setBackgroundColor(theme.path("background").asText(null));
        advanceRevision(template);
    }

    private InvitationTemplate lock(Long id, Long revision) {
        var template = requireExists(templates.findForUpdate(id).orElse(null));
        legacyMigration.ensureCreativeDraft(template);
        checkRevision(template, revision);
        return template;
    }

    private static void checkRevision(InvitationTemplate template, Long revision) {
        if (revision == null || template.getCreativeDraftRevision() != revision) {
            throw new ApiException(HttpStatus.CONFLICT, "CREATIVE_DRAFT_CONFLICT", "This draft changed in another session. Reload before saving.",
                    Map.of("revision", template.getCreativeDraftRevision()));
        }
    }

    private static InvitationTemplate requireExists(InvitationTemplate template) {
        if (template == null) throw new ApiException(HttpStatus.NOT_FOUND, "Creative template not found");
        return template;
    }

    private static InvitationTemplate require(InvitationTemplate template) {
        if (template == null || !template.isCreative()) throw new ApiException(HttpStatus.NOT_FOUND, "Creative template not found");
        return template;
    }

    private String uniqueCopyCode(String sourceCode) {
        String base = (sourceCode == null || sourceCode.isBlank() ? "template" : sourceCode.trim())
                .replaceFirst("^creative-", "");
        String candidate = "creative-" + base + "-copy";
        int suffix = 2;
        while (!templates.findAllByCodeIgnoreCaseOrderByCreatedAtDesc(candidate).isEmpty()) {
            candidate = "creative-" + base + "-copy-" + suffix++;
        }
        return candidate;
    }

    private static void advanceRevision(InvitationTemplate template) {
        template.setCreativeDraftRevision(template.getCreativeDraftRevision() + 1);
    }

    private Draft response(InvitationTemplate template) {
        var active = template.getCreativeActiveVersion();
        return new Draft(com.koupreng.backend.admin.api.dto.AdminTemplateResponse.from(template), template.getCreativeDraftRevision(),
                template.getCreativeDraftName(), CreativeTemplateContract.wireDocument(CreativeTemplateContract.read(template.getCreativeDraftJson())), active == null ? null : active.getId());
    }

    private void log(Authentication actor, HttpServletRequest request, InvitationTemplate template, String action, Map<String, ?> metadata) {
        audit.logAdminAction(actor, action, "TEMPLATE", template.getId(), action.replace('_', ' '), request, metadata);
    }

    private void invalidateCatalogCache() {
        if (catalogCacheService != null) {
            catalogCacheService.invalidateAfterCommit();
        }
    }
}
