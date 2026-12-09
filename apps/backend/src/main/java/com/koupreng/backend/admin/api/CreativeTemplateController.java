package com.koupreng.backend.admin.api;

import com.koupreng.backend.shared.response.ApiResponse;
import com.koupreng.backend.template.api.dto.CreativeTemplateModels.*;
import com.koupreng.backend.template.application.CreativeTemplateContract;
import com.koupreng.backend.template.application.CreativeTemplateLibrary;
import com.koupreng.backend.template.application.CreativeTemplateService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/api/v1/admin/templates/creative")
@RequiredArgsConstructor
public class CreativeTemplateController {
    private final CreativeTemplateService studio;
    private final CreativeTemplateLibrary library;

    @GetMapping("/contract")
    public ApiResponse<Map<String, Object>> getCreativeContract() {
        return ApiResponse.success("Component contract", CreativeTemplateContract.definition());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Draft> createCreativeTemplate(@Valid @RequestBody Create input, Authentication actor, HttpServletRequest request) {
        return ApiResponse.success("Draft created", studio.create(input, actor, request));
    }

    @GetMapping("/{id}")
    public ApiResponse<Draft> getCreativeDraft(@PathVariable Long id, Authentication actor, HttpServletRequest request) {
        return ApiResponse.success("Draft loaded", studio.draft(id, actor, request));
    }

    @PostMapping("/{id}/duplicate")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Draft> duplicateCreativeTemplate(@PathVariable Long id, @RequestBody(required = false) Duplicate input,
                                                        Authentication actor, HttpServletRequest request) {
        return ApiResponse.success("Template duplicated", studio.duplicate(id, input, actor, request));
    }

    @PatchMapping("/{id}/metadata")
    public ApiResponse<Draft> updateCreativeMetadata(@PathVariable Long id, @Valid @RequestBody UpdateMetadata input,
                                                     Authentication actor, HttpServletRequest request) {
        return ApiResponse.success("Template metadata updated", studio.updateMetadata(id, input, actor, request));
    }

    @PostMapping("/migrate-legacy")
    public ApiResponse<Map<String, Integer>> migrateAllLegacyTemplates() {
        return ApiResponse.success("Legacy templates migrated", Map.of("migrated", studio.migrateAllLegacy()));
    }

    @PutMapping("/{id}")
    public ApiResponse<Draft> saveCreativeDraft(@PathVariable Long id, @Valid @RequestBody SaveDraft input) {
        return ApiResponse.success("Draft saved", studio.save(id, input));
    }

    @PostMapping("/{id}/validate")
    public ApiResponse<Validation> validateCreativeDraft(@PathVariable Long id, @Valid @RequestBody SaveDraft input) {
        return ApiResponse.success("Draft validated", studio.validate(id, input));
    }

    @PostMapping("/{id}/publish")
    public ApiResponse<Draft> publishCreativeTemplate(@PathVariable Long id, @Valid @RequestBody Publish input, Authentication actor, HttpServletRequest request) {
        return ApiResponse.success("Template published", studio.publish(id, input, actor, request));
    }

    @GetMapping("/{id}/versions")
    public ApiResponse<List<Version>> listCreativeVersions(@PathVariable Long id) {
        return ApiResponse.success("Versions loaded", studio.history(id));
    }

    @PostMapping("/{id}/versions/{versionId}/restore")
    public ApiResponse<Draft> restoreCreativeVersion(@PathVariable Long id, @PathVariable Long versionId, @Valid @RequestBody Publish input,
                                      @RequestParam(defaultValue = "false") boolean activate, Authentication actor, HttpServletRequest request) {
        return ApiResponse.success("Version restored", studio.restore(id, versionId, input, activate, actor, request));
    }

    @GetMapping("/assets")
    public ApiResponse<List<Asset>> listCreativeAssets() {
        return ApiResponse.success("Assets loaded", library.assets());
    }

    @PostMapping(value = "/assets", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Asset> uploadCreativeAsset(@RequestPart("file") MultipartFile file, @Valid @ModelAttribute AssetInput metadata) {
        return ApiResponse.success("Asset uploaded", library.upload(file, metadata));
    }

    @PatchMapping("/assets/{id}")
    public ApiResponse<Asset> updateCreativeAsset(@PathVariable Long id, @Valid @RequestBody AssetUpdate input) {
        return ApiResponse.success("Asset updated", library.updateAsset(id, input));
    }

    @GetMapping("/presets")
    public ApiResponse<List<Preset>> listCreativePresets() {
        return ApiResponse.success("Presets loaded", library.presets());
    }

    @PostMapping("/presets")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Preset> saveCreativePreset(@Valid @RequestBody SavePreset input) {
        return ApiResponse.success("Preset saved", library.createPreset(input));
    }

    @PatchMapping("/presets/{id}")
    public ApiResponse<Preset> updateCreativePreset(@PathVariable Long id, @Valid @RequestBody PresetStatus input) {
        return ApiResponse.success("Preset updated", library.updatePreset(id, input));
    }
}
