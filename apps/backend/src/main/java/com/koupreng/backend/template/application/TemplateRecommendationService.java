package com.koupreng.backend.template.application;

import com.koupreng.backend.invitation.domain.EventType;
import com.koupreng.backend.payment.application.HostedAbaCheckout;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.template.api.dto.PublicTemplateResponse;
import com.koupreng.backend.template.api.dto.TemplateRecommendationResponse;
import com.koupreng.backend.template.domain.InvitationTemplate;
import com.koupreng.backend.template.domain.TemplateCategory;
import com.koupreng.backend.template.infrastructure.persistence.InvitationTemplateRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class TemplateRecommendationService {
    private final InvitationTemplateRepository repository;
    @org.springframework.beans.factory.annotation.Autowired
    private HostedAbaCheckout hostedCheckout;

    public TemplateRecommendationService(InvitationTemplateRepository repository) { this.repository = repository; }

    @Transactional(readOnly = true)
    public List<TemplateRecommendationResponse> recommend(String eventType, String style, String language, String pricePreference) {
        EventType type = parse(EventType.class, eventType);
        TemplateCategory category = style == null || style.isBlank() ? null : parse(TemplateCategory.class, style);
        String mode = normalize(language);
        String price = normalize(pricePreference);
        if (!Set.of("KH", "EN", "BOTH").contains(mode) || !Set.of("ALL", "FREE", "PREMIUM").contains(price)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid language or price preference");
        }
        return repository.findAllByStatusIgnoreCaseOrderBySortOrderAscCreatedAtDesc("ACTIVE").stream()
                .filter(TemplateCatalogService::isPubliclyEligible)
                .filter(t -> t.getSupportedEventTypes().isEmpty() || t.getSupportedEventTypes().contains(type))
                .filter(t -> TemplateCatalogService.supportsLanguage(t, mode))
                .filter(t -> price.equals("ALL") || (price.equals("PREMIUM") == (t.isPremium()
                        || t.getPrice() != null && t.getPrice().signum() > 0)))
                .sorted(Comparator.comparingInt((InvitationTemplate t) -> category == null || category == t.getCategory() ? 100 : 0).reversed()
                        .thenComparingInt(t -> t.getSupportedEventTypes().isEmpty() ? Integer.MAX_VALUE : t.getSupportedEventTypes().size())
                        .thenComparing(InvitationTemplate::isFeatured, Comparator.reverseOrder())
                        .thenComparingInt(InvitationTemplate::getSortOrder)
                        .thenComparing(InvitationTemplate::getId))
                .map(t -> new TemplateRecommendationResponse(
                        PublicTemplateResponse.from(t, hostedCheckout != null && hostedCheckout.enabled()),
                        category == null || category == t.getCategory() ? 100 : 0,
                        category == null || category == t.getCategory()))
                .toList();
    }

    private String normalize(String value) { return value == null ? "" : value.trim().toUpperCase(Locale.ROOT); }
    private <E extends Enum<E>> E parse(Class<E> type, String value) {
        try { return Enum.valueOf(type, normalize(value)); }
        catch (IllegalArgumentException ex) { throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid " + type.getSimpleName()); }
    }
}
