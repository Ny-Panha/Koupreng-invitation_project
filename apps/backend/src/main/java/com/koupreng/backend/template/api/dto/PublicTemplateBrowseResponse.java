package com.koupreng.backend.template.api.dto;

import java.time.Instant;
import java.util.List;

public record PublicTemplateBrowseResponse(
        List<PublicTemplateResponse> items,
        long total,
        int page,
        int size,
        int totalPages,
        long catalogVersion,
        Instant catalogUpdatedAt,
        CatalogStats stats
) {
    public record CatalogStats(long total, long free, long premium, long featured) { }
}
