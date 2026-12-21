package com.koupreng.backend.template.application;

import com.koupreng.backend.invitation.domain.EventType;
import com.koupreng.backend.payment.application.HostedAbaCheckout;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.template.api.dto.PublicTemplateBrowseResponse;
import com.koupreng.backend.template.api.dto.PublicTemplateResponse;
import com.koupreng.backend.template.api.dto.TemplateResponse;
import com.koupreng.backend.template.domain.InvitationTemplate;
import com.koupreng.backend.template.infrastructure.persistence.InvitationTemplateRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class TemplateCatalogService {

    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final Set<String> RETIRED_CODES = Set.of(
            "garden-royal-khmer-wedding",
            "khmer-royal-lotus"
    );
    private static final Set<String> RETIRED_NAMES = Set.of(
            "garden royal khmer wedding",
            "khmer royal lotus"
    );
    private final InvitationTemplateRepository templateRepository;
    private final CatalogCacheService catalogCacheService;

    @Autowired
    private HostedAbaCheckout hostedCheckout;

    public TemplateCatalogService(InvitationTemplateRepository templateRepository) {
        this(templateRepository, null);
    }

    @Autowired
    public TemplateCatalogService(
            InvitationTemplateRepository templateRepository,
            CatalogCacheService catalogCacheService
    ) {
        this.templateRepository = templateRepository;
        this.catalogCacheService = catalogCacheService;
    }

    private static boolean isRetired(InvitationTemplate template) {
        if (template == null) return false;
        if (template.getCode() != null && RETIRED_CODES.contains(template.getCode().toLowerCase(Locale.ROOT))) return true;
        if (template.getName() != null && RETIRED_NAMES.contains(template.getName().toLowerCase(Locale.ROOT))) return true;
        return false;
    }

    public static boolean isPubliclyEligible(InvitationTemplate template) {
        if (template == null || isRetired(template)) return false;
        if (!STATUS_ACTIVE.equalsIgnoreCase(template.getStatus())) return false;
        if (template.getCode() != null && template.getCode().toLowerCase(Locale.ROOT).startsWith("creative-")) {
            return template.getCreativeActiveVersion() != null;
        }
        return true;
    }

    private PublicTemplateResponse toPublicResponse(InvitationTemplate template) {
        return PublicTemplateResponse.from(template, hostedCheckout != null && hostedCheckout.enabled());
    }

    public static boolean supportsLanguage(InvitationTemplate template, String requestedLanguage) {
        if (requestedLanguage == null || requestedLanguage.isBlank() || "ALL".equalsIgnoreCase(requestedLanguage)) {
            return true;
        }
        Set<String> supported = template.getSupportedLanguages();
        if (supported == null || supported.isEmpty()) {
            return true;
        }
        String mode = requestedLanguage.trim().toUpperCase(Locale.ROOT);
        if ("BILINGUAL".equals(mode)) {
            mode = "BOTH";
        }
        if (supported.contains(mode) || supported.contains("BOTH")) {
            return true;
        }
        if ("BOTH".equals(mode)) {
            return supported.contains("KH") && supported.contains("EN");
        }
        return false;
    }

    @Transactional(readOnly = true)
    public List<PublicTemplateResponse> listActiveTemplates() {
        return templateRepository.findAllByStatusIgnoreCaseOrderBySortOrderAscCreatedAtDesc(STATUS_ACTIVE).stream()
                .filter(TemplateCatalogService::isPubliclyEligible)
                .map(this::toPublicResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PublicTemplateBrowseResponse browseActiveTemplates(
            String q,
            String category,
            String tier,
            String lang,
            Boolean featured,
            String sort,
            int page,
            int size
    ) {
        return browseActiveTemplates(q, null, category, tier, lang, featured, sort, page, size);
    }

    @Transactional(readOnly = true)
    public PublicTemplateBrowseResponse browseActiveTemplates(
            String q,
            String eventType,
            String category,
            String tier,
            String lang,
            Boolean featured,
            String sort,
            int page,
            int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(48, Math.max(1, size));

        List<InvitationTemplate> eligible = templateRepository
                .findAllByStatusIgnoreCaseOrderBySortOrderAscCreatedAtDesc(STATUS_ACTIVE)
                .stream()
                .filter(TemplateCatalogService::isPubliclyEligible)
                .toList();

        long totalAll = eligible.size();
        long freeAll = eligible.stream().filter(t -> !isTierPremium(t)).count();
        long premiumAll = totalAll - freeAll;
        long featuredAll = eligible.stream().filter(InvitationTemplate::isFeatured).count();

        String normalizedQ = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        EventType parsedEventType = parseEventType(eventType);
        String rawCategory = category == null ? "ALL" : category.trim().toUpperCase(Locale.ROOT);
        String normalizedCategory = "ANCIENT".equals(rawCategory) ? "TRADITIONAL" : rawCategory;
        String normalizedTier = tier == null ? "ALL" : tier.trim().toUpperCase(Locale.ROOT);
        String normalizedLang = lang == null ? "ALL" : lang.trim().toUpperCase(Locale.ROOT);
        String normalizedSort = sort == null ? "curated" : sort.trim().toLowerCase(Locale.ROOT);

        List<InvitationTemplate> filtered = eligible.stream()
                .filter(t -> featured == null || t.isFeatured() == featured)
                .filter(t -> supportsEventType(t, parsedEventType))
                .filter(t -> "ALL".equals(normalizedCategory)
                        || (t.getCategory() != null && normalizedCategory.equals(t.getCategory().name())))
                .filter(t -> "ALL".equals(normalizedTier)
                        || ("FREE".equals(normalizedTier) && !isTierPremium(t))
                        || ("PREMIUM".equals(normalizedTier) && isTierPremium(t)))
                .filter(t -> supportsLanguage(t, normalizedLang))
                .filter(t -> matchesQuery(t, normalizedQ))
                .sorted(buildComparator(normalizedSort, parsedEventType))
                .toList();

        long totalMatched = filtered.size();
        int totalPages = totalMatched == 0 ? 0 : (int) Math.ceil((double) totalMatched / safeSize);
        int fromIndex = Math.min(safePage * safeSize, filtered.size());
        int toIndex = Math.min(fromIndex + safeSize, filtered.size());

        List<PublicTemplateResponse> pageItems = filtered.subList(fromIndex, toIndex).stream()
                .map(this::toPublicResponse)
                .toList();

        return new PublicTemplateBrowseResponse(
                pageItems,
                totalMatched,
                safePage,
                safeSize,
                totalPages,
                catalogVersion(),
                catalogLastModified(),
                new PublicTemplateBrowseResponse.CatalogStats(totalAll, freeAll, premiumAll, featuredAll)
        );
    }

    @Transactional(readOnly = true)
    public PublicTemplateResponse getActiveTemplate(Long templateId) {
        return templateRepository.findByIdAndStatusIgnoreCase(templateId, STATUS_ACTIVE)
                .filter(TemplateCatalogService::isPubliclyEligible)
                .map(this::toPublicResponse)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Template not found"));
    }

    @Transactional(readOnly = true)
    public PublicTemplateResponse getActiveTemplateByCode(String code) {
        if (code != null && (RETIRED_CODES.contains(code.toLowerCase(Locale.ROOT)) || RETIRED_NAMES.contains(code.toLowerCase(Locale.ROOT)))) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Template not found");
        }
        return templateRepository.findByCodeIgnoreCaseAndStatusIgnoreCase(code, STATUS_ACTIVE)
                .filter(TemplateCatalogService::isPubliclyEligible)
                .map(this::toPublicResponse)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Template not found"));
    }

    @Transactional(readOnly = true)
    public List<TemplateResponse> list() {
        return templateRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(TemplateResponse::from)
                .toList();
    }

    public long catalogVersion() {
        return catalogCacheService == null ? 1L : catalogCacheService.currentVersion();
    }

    public Instant catalogLastModified() {
        return catalogCacheService == null ? Instant.EPOCH : catalogCacheService.lastModified();
    }

    private static boolean isTierPremium(InvitationTemplate t) {
        return t.isPremium() || (t.getPrice() != null && t.getPrice().signum() > 0);
    }

    private static boolean matchesQuery(InvitationTemplate t, String query) {
        if (query.isEmpty()) return true;
        return contains(t.getName(), query)
                || contains(t.getCode(), query)
                || contains(t.getCategory() == null ? null : t.getCategory().name(), query)
                || contains(t.getDescription(), query);
    }

    private static boolean contains(String source, String query) {
        return source != null && source.toLowerCase(Locale.ROOT).contains(query);
    }

    private static EventType parseEventType(String eventType) {
        if (eventType == null || eventType.isBlank()) return null;
        String normalized = eventType.trim().toUpperCase(Locale.ROOT);
        if ("ALL".equals(normalized)) return null;
        try {
            return EventType.valueOf(normalized);
        } catch (IllegalArgumentException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid eventType");
        }
    }

    private static boolean supportsEventType(InvitationTemplate template, EventType eventType) {
        if (eventType == null) return true;
        Set<EventType> supported = template.getSupportedEventTypes();
        if (supported == null || supported.isEmpty()) {
            String code = template.getCode() == null ? "" : template.getCode().toLowerCase(Locale.ROOT);
            return eventType == EventType.WEDDING || !code.contains("wedding");
        }
        return supported.contains(eventType);
    }

    private static Comparator<InvitationTemplate> buildComparator(String sort, EventType eventType) {
        return switch (sort) {
            case "newest" -> Comparator.comparing(InvitationTemplate::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder()));
            case "name-asc" -> Comparator.comparing(t -> t.getName() == null ? "" : t.getName(), String.CASE_INSENSITIVE_ORDER);
            case "name-desc" -> Comparator.<InvitationTemplate, String>comparing(
                    t -> t.getName() == null ? "" : t.getName(), String.CASE_INSENSITIVE_ORDER).reversed();
            default -> {
                Comparator<InvitationTemplate> curated = Comparator.comparing(InvitationTemplate::isFeatured).reversed()
                        .thenComparing(t -> t.getSortOrder() == null ? 0 : t.getSortOrder())
                        .thenComparing(InvitationTemplate::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder()));
                if (eventType == null) yield curated;
                yield Comparator.<InvitationTemplate>comparingInt(t -> {
                            Set<EventType> supported = t.getSupportedEventTypes();
                            return (supported == null || supported.isEmpty()) ? Integer.MAX_VALUE : supported.size();
                        })
                        .thenComparing(curated);
            }
        };
    }
}
