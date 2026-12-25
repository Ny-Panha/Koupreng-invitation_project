package com.koupreng.backend.music.application;

import com.koupreng.backend.audit.application.AuditLogService;
import com.koupreng.backend.media.application.port.StorageService;
import com.koupreng.backend.media.application.port.StorageUploadResult;
import com.koupreng.backend.media.domain.MediaType;
import com.koupreng.backend.music.api.dto.MusicTrackModels.ImportMusicUrlRequest;
import com.koupreng.backend.music.api.dto.MusicTrackModels.MusicTrackResponse;
import com.koupreng.backend.music.domain.MusicTrack;
import com.koupreng.backend.music.infrastructure.persistence.MusicTrackRepository;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.shared.security.FileUploadValidator;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class MusicTrackService {

    private static final Logger log = LoggerFactory.getLogger(MusicTrackService.class);
    private static final Set<String> AUDIO_MIMES = Set.of("audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg");
    private static final List<String> COVER_CLASSES = List.of("cover-1", "cover-2", "cover-3", "cover-4");

    private final MusicTrackRepository repository;
    private final StorageService storageService;
    private final FileUploadValidator uploadValidator;
    private final MusicUrlDownloader urlDownloader;
    private final AuditLogService auditLogService;
    private final Path staticMusicDir;

    public MusicTrackService(
            MusicTrackRepository repository,
            StorageService storageService,
            FileUploadValidator uploadValidator,
            MusicUrlDownloader urlDownloader,
            AuditLogService auditLogService,
            @Value("${app.music.static-dir:../frontend-user/public/music}") String staticMusicDir
    ) {
        this.repository = repository;
        this.storageService = storageService;
        this.uploadValidator = uploadValidator;
        this.urlDownloader = urlDownloader;
        this.auditLogService = auditLogService;
        Path configuredDir = Path.of(staticMusicDir).toAbsolutePath().normalize();
        if (Files.isDirectory(configuredDir)) {
            this.staticMusicDir = configuredDir;
        } else {
            Path repoRootFallback = Path.of("apps/frontend-user/public/music").toAbsolutePath().normalize();
            this.staticMusicDir = Files.isDirectory(repoRootFallback) ? repoRootFallback : configuredDir;
        }
    }

    @Transactional(readOnly = true)
    public List<MusicTrackResponse> listAll() {
        return repository.findAllByOrderBySortOrderAscIdDesc().stream()
                .map(MusicTrackService::toResponse)
                .toList();
    }

    @Transactional
    public MusicTrackResponse importFromUrl(
            ImportMusicUrlRequest request,
            Authentication actor,
            HttpServletRequest httpRequest
    ) {
        MusicUrlDownloader.DownloadedAudio downloaded = urlDownloader.download(request.url());
        MultipartFile file = new InMemoryMultipartFile(
                "file",
                downloaded.filename(),
                downloaded.contentType(),
                downloaded.bytes()
        );
        uploadValidator.validateMedia(file);
        StorageUploadResult stored = storageService.upload(file, MediaType.BACKGROUND_MUSIC, 0L);
        registerRollbackCleanup(stored);

        String resolvedTitle = firstNonBlank(request.title(), downloaded.detectedTitle(), stripExtension(downloaded.filename()), "Downloaded Song");
        String resolvedArtist = firstNonBlank(request.artist(), downloaded.detectedArtist(), "Koupreng");
        String resolvedDesc = firstNonBlank(request.description(), "បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ");

        MusicTrack track = buildTrackEntity(
                resolvedTitle,
                resolvedArtist,
                resolvedDesc,
                downloaded.detectedDuration(),
                request.url().trim(),
                stored,
                downloaded.contentType(),
                downloaded.bytes().length
        );
        MusicTrack saved = repository.saveAndFlush(track);
        logAdmin(actor, httpRequest, "MUSIC_TRACK_IMPORTED", saved, Map.of(
                "trackCode", saved.getTrackCode(),
                "sourceUrl", saved.getSourceUrl() == null ? "" : saved.getSourceUrl(),
                "fileSize", saved.getFileSize()
        ));
        return toResponse(saved);
    }

    @Transactional
    public MusicTrackResponse uploadTrack(
            MultipartFile file,
            String title,
            String artist,
            String description,
            Authentication actor,
            HttpServletRequest httpRequest
    ) {
        uploadValidator.validateMedia(file);
        String mime = file.getContentType() == null ? "" : file.getContentType().trim().toLowerCase(Locale.ROOT);
        if ("audio/mp3".equals(mime)) {
            mime = "audio/mpeg";
        }
        if (!AUDIO_MIMES.contains(mime)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Choose a supported MP3, WAV, or OGG audio file");
        }

        StorageUploadResult stored = storageService.upload(file, MediaType.BACKGROUND_MUSIC, 0L);
        registerRollbackCleanup(stored);

        String fallbackTitle = stripExtension(file.getOriginalFilename());
        String resolvedTitle = firstNonBlank(title, fallbackTitle, "Uploaded Song");
        String resolvedArtist = firstNonBlank(artist, "Koupreng");
        String resolvedDesc = firstNonBlank(description, "បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ");

        MusicTrack track = buildTrackEntity(
                resolvedTitle,
                resolvedArtist,
                resolvedDesc,
                null,
                null,
                stored,
                mime,
                file.getSize()
        );
        MusicTrack saved = repository.saveAndFlush(track);
        logAdmin(actor, httpRequest, "MUSIC_TRACK_UPLOADED", saved, Map.of(
                "trackCode", saved.getTrackCode(),
                "fileSize", saved.getFileSize()
        ));
        return toResponse(saved);
    }

    @Transactional
    public void deleteTrack(Long id, Authentication actor, HttpServletRequest httpRequest) {
        MusicTrack track = repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Music track not found"));
        String storageProvider = track.getStorageProvider();
        String storageKey = track.getStorageKey();
        String trackCode = track.getTrackCode();
        String title = track.getTitle();

        repository.delete(track);
        repository.flush();

        Runnable deleteFile = () -> deleteStoredAudio(storageProvider, storageKey);
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    deleteFile.run();
                }
            });
        } else {
            deleteFile.run();
        }

        logAdmin(actor, httpRequest, "MUSIC_TRACK_DELETED", track, Map.of(
                "trackCode", trackCode,
                "title", title,
                "storageProvider", storageProvider
        ));
    }

    private void deleteStoredAudio(String storageProvider, String storageKey) {
        if (storageKey == null || storageKey.isBlank()) {
            return;
        }
        try {
            if ("static".equalsIgnoreCase(storageProvider)) {
                deleteStaticMusicFile(storageKey);
            } else {
                storageService.delete(storageKey, MediaType.BACKGROUND_MUSIC);
            }
        } catch (RuntimeException ex) {
            log.warn("Audio file cleanup failed for provider={} key={}: {}", storageProvider, storageKey, ex.getMessage());
        }
    }

    void deleteStaticMusicFile(String filename) {
        if (filename.contains("/") || filename.contains("\\") || filename.contains("..")) {
            log.warn("Refusing to delete invalid static music path: {}", filename);
            return;
        }
        Path candidate = staticMusicDir.resolve(filename).normalize();
        if (!candidate.startsWith(staticMusicDir)) {
            log.warn("Refusing to delete static music path outside root: {}", filename);
            return;
        }
        try {
            Files.deleteIfExists(candidate);
        } catch (IOException ex) {
            log.warn("Could not delete static music file {}: {}", candidate, ex.getMessage());
        }
    }

    private MusicTrack buildTrackEntity(
            String title,
            String artist,
            String description,
            String duration,
            String sourceUrl,
            StorageUploadResult stored,
            String mimeType,
            long fileSize
    ) {
        String trimmedTitle = truncate(title, 200);
        MusicTrack track = new MusicTrack();
        track.setTrackCode(uniqueTrackCode(trimmedTitle));
        track.setTitle(trimmedTitle);
        track.setTitleEn(trimmedTitle);
        track.setArtist(truncate(artist, 200));
        track.setDescription(truncate(description, 300));
        track.setDuration(duration == null ? null : truncate(duration, 20));
        track.setCoverClass(COVER_CLASSES.get(Math.abs(track.getTrackCode().hashCode()) % COVER_CLASSES.size()));
        track.setFileUrl(stored.fileUrl());
        track.setSourceUrl(sourceUrl == null ? null : truncate(sourceUrl, 1000));
        track.setStorageKey(stored.publicId());
        track.setStorageProvider(stored.storageProvider());
        track.setMimeType(mimeType == null || mimeType.isBlank() ? "audio/mpeg" : mimeType);
        track.setFileSize(Math.max(0L, fileSize));
        track.setSortOrder(0);
        Instant now = Instant.now();
        track.setCreatedAt(now);
        track.setUpdatedAt(now);
        return track;
    }

    private String uniqueTrackCode(String title) {
        String slug = title.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        if (slug.isBlank()) {
            slug = "song";
        }
        if (slug.length() > 80) {
            slug = slug.substring(0, 80).replaceAll("-$", "");
        }
        String candidate = slug;
        int attempt = 0;
        while (repository.existsByTrackCode(candidate)) {
            attempt++;
            candidate = slug + "-" + UUID.randomUUID().toString().substring(0, 6);
            if (attempt > 10) {
                candidate = "song-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
                break;
            }
        }
        return candidate;
    }

    private void registerRollbackCleanup(StorageUploadResult stored) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_ROLLED_BACK) return;
                try {
                    storageService.delete(stored.publicId(), MediaType.BACKGROUND_MUSIC);
                } catch (RuntimeException ex) {
                    log.warn("Music track rollback cleanup failed for {}", stored.publicId());
                }
            }
        });
    }

    private void logAdmin(Authentication actor, HttpServletRequest request, String action, MusicTrack track, Map<String, Object> metadata) {
        if (actor == null || auditLogService == null) {
            return;
        }
        auditLogService.logAdminAction(
                actor,
                action,
                "MUSIC_TRACK",
                track.getId(),
                action.replace('_', ' '),
                request,
                metadata
        );
    }

    private static MusicTrackResponse toResponse(MusicTrack track) {
        return new MusicTrackResponse(
                track.getId(),
                track.getTrackCode(),
                track.getTitle(),
                track.getTitleEn(),
                track.getArtist(),
                track.getDescription(),
                track.getDuration(),
                track.getCoverClass(),
                track.getFileUrl(),
                track.getSourceUrl(),
                track.getStorageProvider(),
                track.getMimeType(),
                track.getFileSize(),
                track.getCreatedAt()
        );
    }

    private static String stripExtension(String filename) {
        if (filename == null || filename.isBlank()) return null;
        return filename.trim().replaceFirst("\\.[^.]+$", "").trim();
    }

    private static String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value.trim();
            }
        }
        return null;
    }

    private static String truncate(String value, int max) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.length() <= max ? trimmed : trimmed.substring(0, max);
    }

    private record InMemoryMultipartFile(
            String name,
            String originalFilename,
            String contentType,
            byte[] bytes
    ) implements MultipartFile {

        @Override
        public String getName() {
            return name;
        }

        @Override
        public String getOriginalFilename() {
            return originalFilename;
        }

        @Override
        public String getContentType() {
            return contentType;
        }

        @Override
        public boolean isEmpty() {
            return bytes == null || bytes.length == 0;
        }

        @Override
        public long getSize() {
            return bytes == null ? 0 : bytes.length;
        }

        @Override
        public byte[] getBytes() {
            return bytes == null ? new byte[0] : bytes.clone();
        }

        @Override
        public InputStream getInputStream() {
            return new ByteArrayInputStream(bytes == null ? new byte[0] : bytes);
        }

        @Override
        public void transferTo(File dest) throws IOException {
            Files.write(dest.toPath(), getBytes());
        }
    }
}
