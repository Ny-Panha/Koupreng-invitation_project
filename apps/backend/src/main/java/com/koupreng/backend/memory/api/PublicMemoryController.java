package com.koupreng.backend.memory.api;

import com.koupreng.backend.memory.api.dto.MemoryResponse;
import com.koupreng.backend.memory.application.MemoryService;
import com.koupreng.backend.shared.response.ApiResponse;
import com.koupreng.backend.shared.security.ClientAddressResolver;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/public")
@Tag(name = "Public Memories & Photographer Portal", description = "Approved guest memories viewing, moderated guest submissions, and scoped photographer upload portal.")
public class PublicMemoryController {

    private final MemoryService memoryService;
    private final ClientAddressResolver clientAddressResolver;

    public PublicMemoryController(MemoryService memoryService, ClientAddressResolver clientAddressResolver) {
        this.memoryService = memoryService;
        this.clientAddressResolver = clientAddressResolver;
    }

    @GetMapping("/invitations/{slug}/memories")
    public ResponseEntity<ApiResponse<Map<String, Object>>> listInvitationMemories(
            @PathVariable String slug, @RequestParam(required = false) String token,
            @RequestParam(required = false) String accessToken, @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "48") int size, HttpServletRequest request) {
        return ResponseEntity.ok().header("Cache-Control", "private, no-store").header("Referrer-Policy", "no-referrer")
                .body(ApiResponse.success("Approved memories fetched", memoryService.listInvitationMemories(
                        slug, token, accessToken, page, size, clientAddressResolver.resolve(request))));
    }

    @GetMapping("/invitations/{slug}/memories/{memoryId}/content")
    public ResponseEntity<Resource> readInvitationMemory(
            @PathVariable String slug, @PathVariable Long memoryId, @RequestParam(required = false) String token,
            @RequestParam(required = false) String accessToken, HttpServletRequest request) {
        var content = memoryService.readInvitationMemory(slug, token, accessToken, memoryId, clientAddressResolver.resolve(request));
        return ResponseEntity.ok().header("Cache-Control", "private, no-store").header("Referrer-Policy", "no-referrer")
                .header("X-Content-Type-Options", "nosniff").contentType(MediaType.parseMediaType(content.mimeType()))
                .body(content.resource());
    }

    @GetMapping("/welcome/{slug}/memories")
    public ResponseEntity<ApiResponse<Map<String, Object>>> listPublicMemories(
            @PathVariable String slug,
            @RequestParam(name = "w") String welcomeToken,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size,
            HttpServletRequest servletRequest
    ) {
        return ResponseEntity.ok()
                .header("Cache-Control", "no-store, private")
                .header("Referrer-Policy", "no-referrer")
                .body(ApiResponse.success(
                        "Approved memories fetched",
                        memoryService.listPublicApprovedMemories(slug, welcomeToken, page, size, clientAddressResolver.resolve(servletRequest))
                ));
    }

    @GetMapping("/welcome/{slug}/memories/{memoryId}/content")
    public ResponseEntity<Resource> readPublicMemory(
            @PathVariable String slug,
            @PathVariable Long memoryId,
            @RequestParam(name = "w") String welcomeToken,
            HttpServletRequest servletRequest
    ) {
        MemoryService.MemoryContent content = memoryService.readPublicApprovedContent(
                slug, welcomeToken, memoryId, clientAddressResolver.resolve(servletRequest)
        );
        return ResponseEntity.ok()
                .header("Cache-Control", "no-store, private")
                .header("Referrer-Policy", "no-referrer")
                .header("X-Content-Type-Options", "nosniff")
                .contentType(MediaType.parseMediaType(content.mimeType()))
                .body(content.resource());
    }

    @PostMapping(value = "/welcome/{slug}/memories", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<List<MemoryResponse>>> guestUpload(
            @PathVariable String slug,
            @RequestParam(name = "w") String welcomeToken,
            @RequestParam(required = false) String uploaderName,
            @RequestParam(required = false) String caption,
            @RequestParam(value = "files", required = false) List<MultipartFile> files,
            @RequestParam(value = "file", required = false) MultipartFile file,
            HttpServletRequest servletRequest
    ) {
        List<MultipartFile> uploads = new ArrayList<>();
        if (files != null) uploads.addAll(files);
        if (file != null) uploads.add(file);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Submitted for host approval",
                memoryService.uploadGuestMemories(slug, welcomeToken, uploaderName, caption, uploads, clientAddressResolver.resolve(servletRequest))
        ));
    }

    @GetMapping("/photographer/{slug}/memories")
    public ResponseEntity<ApiResponse<Map<String, Object>>> photographerPortal(
            @PathVariable String slug,
            @RequestParam(name = "access", required = false) String accessQuery,
            @RequestHeader(name = "X-Photographer-Token", required = false) String accessHeader,
            HttpServletRequest servletRequest
    ) {
        String token = (accessHeader != null && !accessHeader.isBlank()) ? accessHeader : accessQuery;
        return ResponseEntity.ok()
                .header("Cache-Control", "no-store, private")
                .header("Referrer-Policy", "no-referrer")
                .body(ApiResponse.success(
                        "Photographer portal ready",
                        memoryService.photographerPortalInfo(slug, token, clientAddressResolver.resolve(servletRequest))
                ));
    }

    @PostMapping(value = "/photographer/{slug}/memories", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<List<MemoryResponse>>> photographerUpload(
            @PathVariable String slug,
            @RequestParam(name = "access", required = false) String accessQuery,
            @RequestHeader(name = "X-Photographer-Token", required = false) String accessHeader,
            @RequestParam(required = false) String albumName,
            @RequestParam(required = false) String caption,
            @RequestParam(value = "files", required = false) List<MultipartFile> files,
            @RequestParam(value = "file", required = false) MultipartFile file,
            HttpServletRequest servletRequest
    ) {
        String token = (accessHeader != null && !accessHeader.isBlank()) ? accessHeader : accessQuery;
        List<MultipartFile> uploads = new ArrayList<>();
        if (files != null) uploads.addAll(files);
        if (file != null) uploads.add(file);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Photographer photos uploaded",
                memoryService.uploadPhotographerMemories(slug, token, albumName, caption, uploads, clientAddressResolver.resolve(servletRequest))
        ));
    }

    @GetMapping("/photographer/{slug}/memories/{memoryId}/content")
    public ResponseEntity<Resource> readPhotographerContent(
            @PathVariable String slug,
            @PathVariable Long memoryId,
            @RequestParam(name = "access", required = false) String accessQuery,
            @RequestHeader(name = "X-Photographer-Token", required = false) String accessHeader,
            HttpServletRequest servletRequest
    ) {
        String token = (accessHeader != null && !accessHeader.isBlank()) ? accessHeader : accessQuery;
        MemoryService.MemoryContent content = memoryService.readPhotographerContent(
                slug, token, memoryId, clientAddressResolver.resolve(servletRequest)
        );
        return ResponseEntity.ok()
                .header("Cache-Control", "private, no-store")
                .header("Referrer-Policy", "no-referrer")
                .header("X-Content-Type-Options", "nosniff")
                .contentType(MediaType.parseMediaType(content.mimeType()))
                .body(content.resource());
    }
}

