package com.koupreng.backend.memory.api;

import com.koupreng.backend.memory.api.dto.*;
import com.koupreng.backend.memory.application.MemoryService;
import com.koupreng.backend.shared.response.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Event Memories", description = "Owner/collaborator wedding memories gallery management, moderation, and photographer upload passes.")
@SecurityRequirement(name = "bearerAuth")
public class MemoryController {

    private final MemoryService memoryService;

    public MemoryController(MemoryService memoryService) {
        this.memoryService = memoryService;
    }

    @GetMapping("/invitations/{invitationId}/memories")
    public ResponseEntity<ApiResponse<Map<String, Object>>> list(
            Authentication authentication,
            @PathVariable Long invitationId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Memories fetched",
                memoryService.listOwnerMemories(authentication, invitationId, page, size)
        ));
    }

    @PostMapping(value = "/invitations/{invitationId}/memories", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<List<MemoryResponse>>> upload(
            Authentication authentication,
            @PathVariable Long invitationId,
            @RequestParam(value = "files", required = false) List<MultipartFile> files,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestParam(required = false) String albumName,
            @RequestParam(required = false) String caption
    ) {
        List<MultipartFile> uploads = new ArrayList<>();
        if (files != null) uploads.addAll(files);
        if (file != null) uploads.add(file);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Memories uploaded",
                memoryService.uploadOwnerMemories(authentication, invitationId, uploads, albumName, caption)
        ));
    }

    @PatchMapping("/invitations/{invitationId}/memories/{memoryId}/moderate")
    public ResponseEntity<ApiResponse<MemoryResponse>> moderate(
            Authentication authentication,
            @PathVariable Long invitationId,
            @PathVariable Long memoryId,
            @Valid @RequestBody MemoryModerationRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Memory moderation updated",
                memoryService.moderate(authentication, invitationId, memoryId, request)
        ));
    }

    @PatchMapping("/invitations/{invitationId}/memories/{memoryId}")
    public ResponseEntity<Void> updateMetadata(Authentication authentication, @PathVariable Long invitationId,
                                               @PathVariable Long memoryId, @Valid @RequestBody MemoryMetadataRequest request) {
        memoryService.updateMetadata(authentication, invitationId, memoryId, request);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/invitations/{invitationId}/memories/{memoryId}")
    public ResponseEntity<ApiResponse<Void>> delete(
            Authentication authentication,
            @PathVariable Long invitationId,
            @PathVariable Long memoryId
    ) {
        memoryService.deleteMemory(authentication, invitationId, memoryId);
        return ResponseEntity.ok(ApiResponse.success("Memory deleted", null));
    }

    @GetMapping("/invitations/{invitationId}/memories/{memoryId}/content")
    public ResponseEntity<Resource> content(
            Authentication authentication,
            @PathVariable Long invitationId,
            @PathVariable Long memoryId
    ) {
        MemoryService.MemoryContent content = memoryService.readOwnerContent(authentication, invitationId, memoryId);
        return ResponseEntity.ok()
                .header("Cache-Control", "private, no-store")
                .header("X-Content-Type-Options", "nosniff")
                .contentType(MediaType.parseMediaType(content.mimeType()))
                .body(content.resource());
    }

    @GetMapping("/invitations/{invitationId}/memories/photographer-passes")
    public ResponseEntity<ApiResponse<List<PhotographerPassResponse>>> listPasses(
            Authentication authentication,
            @PathVariable Long invitationId
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                "Photographer passes fetched",
                memoryService.listPhotographerPasses(authentication, invitationId)
        ));
    }

    @PostMapping("/invitations/{invitationId}/memories/photographer-passes")
    public ResponseEntity<ApiResponse<PhotographerPassResponse>> createPass(
            Authentication authentication,
            @PathVariable Long invitationId,
            @Valid @RequestBody CreatePhotographerPassRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Photographer pass created",
                memoryService.createPhotographerPass(authentication, invitationId, request)
        ));
    }

    @DeleteMapping("/invitations/{invitationId}/memories/photographer-passes/{passId}")
    public ResponseEntity<ApiResponse<Void>> revokePass(
            Authentication authentication,
            @PathVariable Long invitationId,
            @PathVariable Long passId
    ) {
        memoryService.revokePhotographerPass(authentication, invitationId, passId);
        return ResponseEntity.ok(ApiResponse.success("Photographer pass revoked", null));
    }
}

