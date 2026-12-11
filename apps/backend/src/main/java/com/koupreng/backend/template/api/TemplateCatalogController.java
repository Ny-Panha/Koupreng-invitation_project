package com.koupreng.backend.template.api;

import io.swagger.v3.oas.annotations.tags.Tag;
import com.koupreng.backend.shared.response.ApiResponse;
import com.koupreng.backend.template.api.dto.PublicTemplateBrowseResponse;
import com.koupreng.backend.template.api.dto.PublicTemplateResponse;
import com.koupreng.backend.template.application.TemplateCatalogService;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/templates")
@Tag(name = "Templates", description = "Public active invitation template catalog.")
public class TemplateCatalogController {

    private final TemplateCatalogService templateCatalogService;

    public TemplateCatalogController(TemplateCatalogService templateCatalogService) {
        this.templateCatalogService = templateCatalogService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<PublicTemplateResponse>>> listTemplates() {
        return withCatalogHeaders(ResponseEntity.ok())
                .body(ApiResponse.success(
                        "Templates fetched successfully",
                        templateCatalogService.listActiveTemplates()
                ));
    }

    @GetMapping("/browse")
    public ResponseEntity<ApiResponse<PublicTemplateBrowseResponse>> browseTemplates(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String eventType,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String tier,
            @RequestParam(required = false) String lang,
            @RequestParam(required = false) Boolean featured,
            @RequestParam(defaultValue = "curated") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        return withCatalogHeaders(ResponseEntity.ok())
                .body(ApiResponse.success(
                        "Templates catalog fetched successfully",
                        templateCatalogService.browseActiveTemplates(q, eventType, category, tier, lang, featured, sort, page, size)
                ));
    }

    @GetMapping("/version")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getCatalogVersion() {
        long version = templateCatalogService.catalogVersion();
        Instant updatedAt = templateCatalogService.catalogLastModified();
        return withCatalogHeaders(ResponseEntity.ok())
                .body(ApiResponse.success(
                        "Catalog version",
                        Map.of("version", version, "updatedAt", updatedAt.toString())
                ));
    }

    @GetMapping("/{templateId}")
    public ResponseEntity<ApiResponse<PublicTemplateResponse>> getTemplate(@PathVariable Long templateId) {
        return withCatalogHeaders(ResponseEntity.ok())
                .body(ApiResponse.success(
                        "Template fetched successfully",
                        templateCatalogService.getActiveTemplate(templateId)
                ));
    }

    @GetMapping("/slug/{code}")
    public ResponseEntity<ApiResponse<PublicTemplateResponse>> getTemplateByCode(@PathVariable String code) {
        return withCatalogHeaders(ResponseEntity.ok())
                .body(ApiResponse.success(
                        "Template fetched successfully",
                        templateCatalogService.getActiveTemplateByCode(code)
                ));
    }

    private ResponseEntity.BodyBuilder withCatalogHeaders(ResponseEntity.BodyBuilder builder) {
        long version = templateCatalogService.catalogVersion();
        return builder
                .cacheControl(CacheControl.noCache().mustRevalidate())
                .eTag("\"catalog-v" + version + "\"")
                .header("X-Catalog-Version", String.valueOf(version));
    }
}
