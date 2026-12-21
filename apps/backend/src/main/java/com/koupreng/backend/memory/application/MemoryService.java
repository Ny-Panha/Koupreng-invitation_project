package com.koupreng.backend.memory.application;

import com.koupreng.backend.audit.application.AuditLogService;
import com.koupreng.backend.invitation.application.EventAccessPolicy.Permission;
import com.koupreng.backend.invitation.application.InvitationService;
import com.koupreng.backend.invitation.domain.UserInvitation;
import com.koupreng.backend.media.application.port.StorageService;
import com.koupreng.backend.media.application.port.StorageUploadResult;
import com.koupreng.backend.media.domain.MediaType;
import com.koupreng.backend.memory.api.dto.*;
import com.koupreng.backend.memory.domain.*;
import com.koupreng.backend.memory.infrastructure.persistence.EventMemoryRepository;
import com.koupreng.backend.memory.infrastructure.persistence.EventPhotographerPassRepository;
import com.koupreng.backend.shared.config.AppProperties;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.shared.security.RateLimitService;
import com.koupreng.backend.user.application.CurrentUserService;
import com.koupreng.backend.user.domain.AppUser;
import com.koupreng.backend.welcome.application.WelcomeHubService;
import com.koupreng.backend.welcome.domain.EventWelcomeQr;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
public class MemoryService {

    private static final int MAX_MEMORIES_PER_EVENT = 300;
    private static final int MAX_PHOTOGRAPHER_PASSES = 10;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final EventMemoryRepository memoryRepository;
    private final EventPhotographerPassRepository passRepository;
    private final InvitationService invitationService;
    private final WelcomeHubService welcomeHubService;
    private final StorageService storageService;
    private final ImageSanitizer imageSanitizer;
    private final CurrentUserService currentUserService;
    private final RateLimitService rateLimitService;
    private final AuditLogService auditLogService;
    private final AppProperties appProperties;

    public MemoryService(
            EventMemoryRepository memoryRepository,
            EventPhotographerPassRepository passRepository,
            InvitationService invitationService,
            WelcomeHubService welcomeHubService,
            StorageService storageService,
            ImageSanitizer imageSanitizer,
            CurrentUserService currentUserService,
            RateLimitService rateLimitService,
            AuditLogService auditLogService,
            AppProperties appProperties
    ) {
        this.memoryRepository = memoryRepository;
        this.passRepository = passRepository;
        this.invitationService = invitationService;
        this.welcomeHubService = welcomeHubService;
        this.storageService = storageService;
        this.imageSanitizer = imageSanitizer;
        this.currentUserService = currentUserService;
        this.rateLimitService = rateLimitService;
        this.auditLogService = auditLogService;
        this.appProperties = appProperties;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> listOwnerMemories(Authentication auth, Long invitationId, int page, int size) {
        invitationService.requireEventPermission(auth, invitationId, Permission.VIEW_EVENT);
        int boundedSize = Math.max(1, Math.min(60, size));
        Page<EventMemory> result = memoryRepository.findByInvitationIdAndModerationStatusNotOrderByDisplayOrderAscCreatedAtDescIdDesc(
                invitationId, MemoryModerationStatus.REMOVED, PageRequest.of(Math.max(0, page), boundedSize)
        );
        return pagePayload(result, item -> toOwnerResponse(invitationId, item));
    }

    @Transactional
    public List<MemoryResponse> uploadOwnerMemories(
            Authentication auth,
            Long invitationId,
            List<MultipartFile> files,
            String albumName,
            String caption
    ) {
        UserInvitation event = invitationService.requireEventPermission(auth, invitationId, Permission.MANAGE_INVITATION);
        AppUser actor = currentUserService.currentUser(auth);
        return saveUploads(
                event,
                actor,
                MemoryUploaderRole.OWNER,
                actor.getFullName(),
                albumName,
                caption,
                MemoryModerationStatus.APPROVED,
                files
        );
    }

    @Transactional
    public MemoryResponse moderate(
            Authentication auth,
            Long invitationId,
            Long memoryId,
            MemoryModerationRequest request
    ) {
        invitationService.requireEventPermission(auth, invitationId, Permission.MANAGE_INVITATION);
        AppUser actor = currentUserService.currentUser(auth);
        EventMemory memory = memoryRepository.findByIdAndInvitationId(memoryId, invitationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Memory not found"));
        memory.setModerationStatus(request.status());
        memory.setModeratedByUser(actor);
        memory.setModeratedAt(Instant.now());
        EventMemory saved = memoryRepository.save(memory);
        auditLogService.logSystemEvent("MEMORY_MODERATED", "EVENT_MEMORY", memoryId,
                "Moderation updated", Map.of("invitationId", invitationId, "status", request.status().name(), "actorId", actor.getId()));
        return toOwnerResponse(invitationId, saved);
    }

    @Transactional
    public void updateMetadata(Authentication auth, Long invitationId, Long memoryId, MemoryMetadataRequest request) {
        invitationService.requireEventPermission(auth, invitationId, Permission.MANAGE_INVITATION);
        int changed = memoryRepository.updateMetadata(invitationId, memoryId,
                trimLimit(request.albumName(), 120), trimLimit(request.caption(), 500),
                request.displayOrder() == null ? 1_000_001 : request.displayOrder(), Instant.now(),
                MemoryModerationStatus.REMOVED);
        if (changed == 0) throw new ApiException(HttpStatus.NOT_FOUND, "Memory not found");
    }

    @Transactional
    public void deleteMemory(Authentication auth, Long invitationId, Long memoryId) {
        invitationService.requireEventPermission(auth, invitationId, Permission.MANAGE_INVITATION);
        AppUser actor = currentUserService.currentUser(auth);
        EventMemory memory = memoryRepository.findByIdAndInvitationId(memoryId, invitationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Memory not found"));
        String storageKey = memory.getStorageKey();
        memoryRepository.delete(memory);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                deleteMemoryObject(storageKey);
            }
        });
        auditLogService.logSystemEvent("MEMORY_DELETED", "EVENT_MEMORY", memoryId,
                "Memory deleted", Map.of("invitationId", invitationId, "actorId", actor.getId()));
    }

    @Transactional(readOnly = true)
    public MemoryContent readOwnerContent(Authentication auth, Long invitationId, Long memoryId) {
        invitationService.requireEventPermission(auth, invitationId, Permission.VIEW_EVENT);
        EventMemory memory = memoryRepository.findByIdAndInvitationId(memoryId, invitationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Memory not found"));
        if (memory.getModerationStatus() == MemoryModerationStatus.REMOVED) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Memory not found");
        }
        return new MemoryContent(storageService.readPrivate(memory.getStorageKey(), memory.getMimeType()), memory.getMimeType());
    }

    @Transactional(readOnly = true)
    public List<PhotographerPassResponse> listPhotographerPasses(Authentication auth, Long invitationId) {
        UserInvitation event = invitationService.requireEventPermission(auth, invitationId, Permission.MANAGE_INVITATION);
        return passRepository.findByInvitationIdOrderByCreatedAtDesc(invitationId).stream()
                .map(pass -> toPassResponse(event, pass, null))
                .toList();
    }

    @Transactional
    public PhotographerPassResponse createPhotographerPass(
            Authentication auth,
            Long invitationId,
            CreatePhotographerPassRequest request
    ) {
        UserInvitation event = invitationService.requireEventPermission(auth, invitationId, Permission.MANAGE_INVITATION);
        AppUser actor = currentUserService.currentUser(auth);
        long activeCount = passRepository.findByInvitationIdOrderByCreatedAtDesc(invitationId).stream()
                .filter(p -> p.getRevokedAt() == null)
                .count();
        if (activeCount >= MAX_PHOTOGRAPHER_PASSES) {
            throw new ApiException(HttpStatus.CONFLICT, "Revoke an existing photographer pass before creating another");
        }
        String rawToken = generateRawToken();
        EventPhotographerPass pass = new EventPhotographerPass();
        pass.setInvitation(event);
        pass.setLabel(request.label().trim());
        pass.setTokenHash(sha256Hex(rawToken));
        pass.setTokenPrefix(rawToken.substring(0, 8));
        pass.setCreatedByUser(actor);
        EventPhotographerPass saved = passRepository.save(pass);
        auditLogService.logSystemEvent("PHOTOGRAPHER_PASS_CREATED", "EVENT_PHOTOGRAPHER_PASS", saved.getId(),
                "Photographer upload pass created", Map.of("invitationId", invitationId, "actorId", actor.getId()));
        return toPassResponse(event, saved, rawToken);
    }

    @Transactional
    public void revokePhotographerPass(Authentication auth, Long invitationId, Long passId) {
        invitationService.requireEventPermission(auth, invitationId, Permission.MANAGE_INVITATION);
        AppUser actor = currentUserService.currentUser(auth);
        EventPhotographerPass pass = passRepository.findByIdAndInvitationId(passId, invitationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Photographer pass not found"));
        if (pass.getRevokedAt() == null) {
            pass.setRevokedAt(Instant.now());
            passRepository.save(pass);
        }
        auditLogService.logSystemEvent("PHOTOGRAPHER_PASS_REVOKED", "EVENT_PHOTOGRAPHER_PASS", passId,
                "Photographer upload pass revoked", Map.of("invitationId", invitationId, "actorId", actor.getId()));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> listPublicApprovedMemories(String slug, String welcomeToken, int page, int size, String clientIp) {
        rateLimitService.check("welcome-memories-list:" + slug + ":" + safeIp(clientIp), 60, Duration.ofMinutes(1));
        EventWelcomeQr config = welcomeHubService.requireActiveWelcomeAccess(slug, welcomeToken);
        if (!config.isMemoriesEnabled()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Memories gallery is currently disabled by the host");
        }
        UserInvitation event = config.getInvitation();
        int boundedSize = Math.max(1, Math.min(40, size));
        Page<EventMemory> result = memoryRepository.findByInvitationIdAndModerationStatusOrderByDisplayOrderAscCreatedAtDescIdDesc(
                event.getId(), MemoryModerationStatus.APPROVED, PageRequest.of(Math.max(0, page), boundedSize)
        );
        return pagePayload(result, item -> toPublicResponse(slug, welcomeToken, item));
    }

    @Transactional(readOnly = true)
    public MemoryContent readPublicApprovedContent(String slug, String welcomeToken, Long memoryId, String clientIp) {
        rateLimitService.check("welcome-memories-read:" + slug + ":" + safeIp(clientIp), 180, Duration.ofMinutes(1));
        EventWelcomeQr config = welcomeHubService.requireActiveWelcomeAccess(slug, welcomeToken);
        if (!config.isMemoriesEnabled()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Memories gallery is currently disabled");
        }
        EventMemory memory = memoryRepository.findByIdAndInvitationId(memoryId, config.getInvitation().getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Memory not found"));
        if (memory.getModerationStatus() != MemoryModerationStatus.APPROVED) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Memory not found");
        }
        return new MemoryContent(storageService.readPrivate(memory.getStorageKey(), memory.getMimeType()), memory.getMimeType());
    }

    public record InvitationMemory(Long id, String albumName, String caption) {}

    @Transactional(readOnly = true)
    public Map<String, Object> listInvitationMemories(String slug, String token, String accessToken,
                                                     int page, int size, String clientIp) {
        rateLimitService.check("invitation-memories-list:" + slug + ":" + safeIp(clientIp), 60, Duration.ofMinutes(1));
        UserInvitation event = requireInvitationMemories(slug, token, accessToken);
        int boundedSize = Math.max(1, Math.min(48, size));
        Page<EventMemory> result = memoryRepository.findByInvitationIdAndModerationStatusOrderByDisplayOrderAscCreatedAtDescIdDesc(
                event.getId(), MemoryModerationStatus.APPROVED, PageRequest.of(Math.max(0, page), boundedSize));
        return Map.of("items", result.map(item -> new InvitationMemory(item.getId(), item.getAlbumName(), item.getCaption())).getContent(),
                "totalPages", result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public MemoryContent readInvitationMemory(String slug, String token, String accessToken, Long memoryId, String clientIp) {
        rateLimitService.check("invitation-memories-read:" + slug + ":" + safeIp(clientIp), 180, Duration.ofMinutes(1));
        UserInvitation event = requireInvitationMemories(slug, token, accessToken);
        EventMemory memory = memoryRepository.findByIdAndInvitationId(memoryId, event.getId())
                .filter(item -> item.getModerationStatus() == MemoryModerationStatus.APPROVED)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Memory not found"));
        return new MemoryContent(storageService.readPrivate(memory.getStorageKey(), memory.getMimeType()), memory.getMimeType());
    }

    private UserInvitation requireInvitationMemories(String slug, String token, String accessToken) {
        UserInvitation event = invitationService.requirePublicInvitationForView(slug, token, accessToken);
        if (!welcomeHubService.allowsInvitationMemories(event))
            throw new ApiException(HttpStatus.NOT_FOUND, "Memory not found");
        return event;
    }

    @Transactional
    public List<MemoryResponse> uploadGuestMemories(
            String slug,
            String welcomeToken,
            String uploaderName,
            String caption,
            List<MultipartFile> files,
            String clientIp
    ) {
        rateLimitService.check("welcome-memories-guest-upload:" + slug + ":" + safeIp(clientIp), 12, Duration.ofMinutes(5));
        EventWelcomeQr config = welcomeHubService.requireActiveWelcomeAccess(slug, welcomeToken);
        if (!config.isMemoriesEnabled() || !config.isGuestUploadsEnabled()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Guest photo submissions are not enabled for this event");
        }
        List<MemoryResponse> uploaded = saveUploads(
                config.getInvitation(),
                null,
                MemoryUploaderRole.GUEST,
                trimLimit(uploaderName, 150),
                null,
                caption,
                MemoryModerationStatus.PENDING,
                files
        );
        return uploaded.stream().map(m -> new MemoryResponse(
                m.id(), m.uploaderRole(), m.uploaderName(), m.albumName(), m.caption(),
                m.mimeType(), m.fileSize(), m.width(), m.height(), m.moderationStatus(), null, m.displayOrder(), m.createdAt()
        )).toList();
    }

    @Transactional
    public Map<String, Object> photographerPortalInfo(String slug, String passToken, String clientIp) {
        rateLimitService.check("photographer-portal:" + slug + ":" + safeIp(clientIp), 40, Duration.ofMinutes(1));
        EventPhotographerPass pass = requireActivePhotographerPass(slug, passToken);
        UserInvitation event = pass.getInvitation();
        List<MemoryResponse> items = memoryRepository.findByInvitationIdAndModerationStatusNotOrderByDisplayOrderAscCreatedAtDescIdDesc(
                        event.getId(), MemoryModerationStatus.REMOVED, PageRequest.of(0, 60))
                .getContent()
                .stream()
                .filter(this::isPhotographerVisible)
                .map(m -> toPhotographerResponse(slug, passToken, m))
                .toList();
        return Map.of(
                "slug", event.getSlug(),
                "title", event.getTitle() == null ? "" : event.getTitle(),
                "passLabel", pass.getLabel(),
                "autoApprove", autoApprovePhotographerUploads(event),
                "items", items
        );
    }

    @Transactional
    public List<MemoryResponse> uploadPhotographerMemories(
            String slug,
            String passToken,
            String albumName,
            String caption,
            List<MultipartFile> files,
            String clientIp
    ) {
        rateLimitService.check("photographer-upload:" + slug + ":" + safeIp(clientIp), 60, Duration.ofMinutes(5));
        EventPhotographerPass pass = requireActivePhotographerPass(slug, passToken);
        UserInvitation event = pass.getInvitation();
        MemoryModerationStatus initialStatus = autoApprovePhotographerUploads(event)
                ? MemoryModerationStatus.APPROVED
                : MemoryModerationStatus.PENDING;
        List<MemoryResponse> saved = saveUploads(
                event,
                null,
                MemoryUploaderRole.PHOTOGRAPHER,
                pass.getLabel(),
                albumName,
                caption,
                initialStatus,
                files
        );
        return saved.stream().map(m -> new MemoryResponse(
                m.id(), m.uploaderRole(), m.uploaderName(), m.albumName(), m.caption(),
                m.mimeType(), m.fileSize(), m.width(), m.height(), m.moderationStatus(),
                "/api/v1/public/photographer/" + encode(slug) + "/memories/" + m.id() + "/content?access=" + encode(passToken),
                m.displayOrder(), m.createdAt()
        )).toList();
    }

    private boolean autoApprovePhotographerUploads(UserInvitation event) {
        EventWelcomeQr config = welcomeHubService.getConfigOptional(event);
        return config == null || config.isAutoApprovePhotographer();
    }

    @Transactional(readOnly = true)
    public MemoryContent readPhotographerContent(String slug, String passToken, Long memoryId, String clientIp) {
        rateLimitService.check("photographer-read:" + slug + ":" + safeIp(clientIp), 180, Duration.ofMinutes(1));
        EventPhotographerPass pass = requireActivePhotographerPass(slug, passToken);
        EventMemory memory = memoryRepository.findByIdAndInvitationId(memoryId, pass.getInvitation().getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Memory not found"));
        if (!isPhotographerVisible(memory)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Memory not found");
        }
        return new MemoryContent(storageService.readPrivate(memory.getStorageKey(), memory.getMimeType()), memory.getMimeType());
    }

    private boolean isPhotographerVisible(EventMemory memory) {
        var status = memory.getModerationStatus();
        return status == MemoryModerationStatus.APPROVED
                || (status != MemoryModerationStatus.REMOVED && memory.getUploaderRole() == MemoryUploaderRole.PHOTOGRAPHER);
    }

    private EventPhotographerPass requireActivePhotographerPass(String slug, String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Photographer access token is required");
        }
        UserInvitation event = invitationService.requirePublishedEventBySlug(slug);
        EventPhotographerPass pass = passRepository.findByTokenHash(sha256Hex(rawToken.trim()))
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Invalid photographer access pass"));
        if (!Objects.equals(pass.getInvitation().getId(), event.getId())
                || pass.getRevokedAt() != null
                || (pass.getExpiresAt() != null && pass.getExpiresAt().isBefore(Instant.now()))) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Photographer access pass is expired or revoked");
        }
        pass.setLastUsedAt(Instant.now());
        passRepository.save(pass);
        return pass;
    }

    private List<MemoryResponse> saveUploads(
            UserInvitation event,
            AppUser actor,
            MemoryUploaderRole role,
            String uploaderName,
            String albumName,
            String caption,
            MemoryModerationStatus status,
            List<MultipartFile> files
    ) {
        if (files == null || files.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Select at least one image");
        }
        if (files.size() > 15) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Upload at most 15 photos per batch");
        }
        long existingCount = memoryRepository.countByInvitationIdAndModerationStatusNot(event.getId(), MemoryModerationStatus.REMOVED);
        if (existingCount + files.size() > MAX_MEMORIES_PER_EVENT) {
            throw new ApiException(HttpStatus.CONFLICT, "Event memories limit reached (" + MAX_MEMORIES_PER_EVENT + ")");
        }

        List<ImageSanitizer.SanitizedImage> sanitized = new ArrayList<>();
        for (MultipartFile file : files) {
            sanitized.add(imageSanitizer.sanitize(file));
        }

        String safeAlbum = trimLimit(albumName, 120);
        String safeCaption = trimLimit(caption, 500);
        List<MemoryResponse> responses = new ArrayList<>();
        List<String> stagedObjects = new ArrayList<>();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status == STATUS_ROLLED_BACK) {
                    stagedObjects.forEach(MemoryService.this::deleteMemoryObject);
                }
            }
        });
        for (ImageSanitizer.SanitizedImage clean : sanitized) {
            StorageUploadResult upload = storageService.upload(clean.file(), MediaType.MEMORY_IMAGE, event.getId());
            stagedObjects.add(upload.publicId());
            EventMemory entity = new EventMemory();
            entity.setInvitation(event);
            entity.setUploadedByUser(actor);
            entity.setUploaderRole(role);
            entity.setUploaderName(uploaderName);
            entity.setAlbumName(safeAlbum);
            entity.setCaption(safeCaption);
            entity.setStorageKey(upload.publicId());
            entity.setStorageProvider(upload.storageProvider());
            entity.setMimeType(clean.mimeType());
            entity.setFileSize(clean.file().getSize());
            entity.setWidth(clean.width());
            entity.setHeight(clean.height());
            entity.setModerationStatus(status);
            if (status == MemoryModerationStatus.APPROVED && actor != null) {
                entity.setModeratedByUser(actor);
                entity.setModeratedAt(Instant.now());
            }
            EventMemory saved = memoryRepository.save(entity);
            responses.add(toOwnerResponse(event.getId(), saved));
        }
        return responses;
    }

    private void deleteMemoryObject(String storageKey) {
        try {
            storageService.delete(storageKey, MediaType.MEMORY_IMAGE);
        } catch (RuntimeException ignored) {
            // The committed database state still controls which images can be served.
        }
    }

    private Map<String, Object> pagePayload(Page<EventMemory> page, java.util.function.Function<EventMemory, MemoryResponse> mapper) {
        return Map.of(
                "items", page.getContent().stream().map(mapper).toList(),
                "page", page.getNumber(),
                "size", page.getSize(),
                "totalElements", page.getTotalElements(),
                "totalPages", page.getTotalPages()
        );
    }

    private MemoryResponse toOwnerResponse(Long invitationId, EventMemory item) {
        return new MemoryResponse(
                item.getId(),
                item.getUploaderRole().name(),
                item.getUploaderName(),
                item.getAlbumName(),
                item.getCaption(),
                item.getMimeType(),
                item.getFileSize(),
                item.getWidth(),
                item.getHeight(),
                item.getModerationStatus().name(),
                "/api/v1/invitations/" + invitationId + "/memories/" + item.getId() + "/content",
                item.getDisplayOrder(),
                item.getCreatedAt()
        );
    }

    private MemoryResponse toPublicResponse(String slug, String welcomeToken, EventMemory item) {
        return new MemoryResponse(
                item.getId(),
                item.getUploaderRole().name(),
                null,
                item.getAlbumName(),
                item.getCaption(),
                item.getMimeType(),
                item.getFileSize(),
                item.getWidth(),
                item.getHeight(),
                item.getModerationStatus().name(),
                "/api/v1/public/welcome/" + encode(slug) + "/memories/" + item.getId() + "/content?w=" + encode(welcomeToken),
                item.getDisplayOrder(),
                item.getCreatedAt()
        );
    }

    private MemoryResponse toPhotographerResponse(String slug, String passToken, EventMemory item) {
        return new MemoryResponse(
                item.getId(),
                item.getUploaderRole().name(),
                item.getUploaderName(),
                item.getAlbumName(),
                item.getCaption(),
                item.getMimeType(),
                item.getFileSize(),
                item.getWidth(),
                item.getHeight(),
                item.getModerationStatus().name(),
                "/api/v1/public/photographer/" + encode(slug) + "/memories/" + item.getId() + "/content?access=" + encode(passToken),
                item.getDisplayOrder(),
                item.getCreatedAt()
        );
    }

    private PhotographerPassResponse toPassResponse(UserInvitation event, EventPhotographerPass pass, String rawToken) {
        String baseUrl = appProperties.getInvitation().getPublicBaseUrl();
        if (baseUrl == null || baseUrl.isBlank()) baseUrl = "http://localhost:5173";
        baseUrl = baseUrl.replaceAll("/+$", "");
        String slug = event.getSlug() == null || event.getSlug().isBlank() ? "invitation-" + event.getId() : event.getSlug();
        String portalUrl = rawToken == null ? null : (baseUrl + "/photographer/" + encode(slug) + "?access=" + encode(rawToken));
        return new PhotographerPassResponse(
                pass.getId(),
                pass.getLabel(),
                pass.getTokenPrefix(),
                rawToken,
                portalUrl,
                pass.getRevokedAt() == null,
                pass.getLastUsedAt(),
                pass.getRevokedAt(),
                pass.getCreatedAt()
        );
    }

    private String generateRawToken() {
        byte[] bytes = new byte[24];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String sha256Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] hash = md.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder();
            for (byte b : hash) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    private String trimLimit(String value, int max) {
        if (value == null || value.isBlank()) return null;
        String trimmed = value.trim();
        return trimmed.length() > max ? trimmed.substring(0, max) : trimmed;
    }

    private String safeIp(String ip) {
        return ip == null || ip.isBlank() ? "unknown" : ip.trim();
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }

    public record MemoryContent(Resource resource, String mimeType) {}
}
