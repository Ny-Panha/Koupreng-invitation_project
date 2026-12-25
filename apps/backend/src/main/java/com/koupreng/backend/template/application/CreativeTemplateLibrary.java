package com.koupreng.backend.template.application;

import com.koupreng.backend.media.application.port.StorageService;
import com.koupreng.backend.media.domain.MediaType;
import com.koupreng.backend.music.infrastructure.persistence.MusicTrackRepository;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.shared.security.FileUploadValidator;
import com.koupreng.backend.template.api.dto.CreativeTemplateModels.*;
import com.koupreng.backend.template.domain.CreativeTemplateAsset;
import com.koupreng.backend.template.domain.CreativeTemplatePreset;
import com.koupreng.backend.template.infrastructure.persistence.CreativeTemplateAssetRepository;
import com.koupreng.backend.template.infrastructure.persistence.CreativeTemplatePresetRepository;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class CreativeTemplateLibrary {
    private static final Pattern SAFE_TEMPLATE_COVER =
            Pattern.compile("^/templates/[a-z0-9]+(?:-[a-z0-9]+)*/[a-z0-9][a-z0-9._-]*\\.(webp|png|jpg|jpeg|svg)\\z");
    private static final Pattern SAFE_EXISTING_COVER =
            Pattern.compile("^/(templates|creative-assets|images|invitations|facebook)/[a-zA-Z0-9][a-zA-Z0-9/._-]*\\.(webp|png|jpg|jpeg|svg)\\z");
    private final CreativeTemplateAssetRepository assets;
    private final CreativeTemplatePresetRepository presets;
    private final FileUploadValidator uploads;
    private final StorageService storage;
    private final MusicTrackRepository musicTracks;

    @Autowired
    public CreativeTemplateLibrary(
            CreativeTemplateAssetRepository assets,
            CreativeTemplatePresetRepository presets,
            FileUploadValidator uploads,
            StorageService storage,
            @Autowired(required = false) MusicTrackRepository musicTracks
    ) {
        this.assets = assets;
        this.presets = presets;
        this.uploads = uploads;
        this.storage = storage;
        this.musicTracks = musicTracks;
    }

    public CreativeTemplateLibrary(
            CreativeTemplateAssetRepository assets,
            CreativeTemplatePresetRepository presets,
            FileUploadValidator uploads,
            StorageService storage
    ) {
        this(assets, presets, uploads, storage, null);
    }

    @Transactional(readOnly = true)
    public List<Asset> assets() {
        return assets.findTop200ByArchivedFalseOrderByIdDesc().stream().map(Asset::from).toList();
    }

    @Transactional
    public Asset upload(MultipartFile file, AssetInput input) {
        uploads.validateMedia(file);
        String mime = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        MediaType type = switch (mime) {
            case "image/jpeg", "image/png", "image/webp" -> MediaType.GALLERY_IMAGE;
            case "video/mp4", "video/webm" -> MediaType.VIDEO;
            case "audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg" -> MediaType.BACKGROUND_MUSIC;
            default -> throw new ApiException(HttpStatus.BAD_REQUEST, "Choose a supported image, video or audio file");
        };
        var stored = storage.upload(file, type, 0L);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_ROLLED_BACK) return;
                try {
                    storage.delete(stored.publicId(), type);
                } catch (RuntimeException error) {
                    LoggerFactory.getLogger(CreativeTemplateLibrary.class).warn("Creative asset cleanup failed for {}", stored.publicId());
                }
            }
        });
        var asset = new CreativeTemplateAsset();
        asset.setName(input.name().strip());
        asset.setKind(mime.substring(0, mime.indexOf('/')));
        asset.setMimeType(mime);
        asset.setFileSize(file.getSize());
        asset.setStorageKey(stored.publicId());
        asset.setStorageProvider(stored.storageProvider());
        asset.setFileUrl(stored.fileUrl());
        asset.setCollection(input.collection());
        asset.setTags(input.tags());
        asset.setSource(input.source());
        asset.setAuthor(input.author());
        asset.setLicense(input.license());
        asset.setAttribution(input.attribution());
        asset.setCommercialUse(input.commercialUse());
        asset.setRedistribution(input.redistribution());
        return Asset.from(assets.save(asset));
    }

    @Transactional
    public Asset updateAsset(Long id, AssetUpdate input) {
        var asset = assets.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Asset not found"));
        asset.setName(input.name().strip());
        asset.setCollection(input.collection());
        asset.setTags(input.tags());
        asset.setFavorite(input.favorite());
        asset.setArchived(input.archived());
        return Asset.from(asset);
    }

    @Transactional(readOnly = true)
    public List<Preset> presets() {
        return presets.findTop200ByArchivedFalseOrderByIdDesc().stream().map(Preset::from).toList();
    }

    @Transactional
    public Preset createPreset(SavePreset input) {
        Set<Reference> references = new java.util.HashSet<>();
        var component = CreativeTemplateContract.fromWire(input.component());
        CreativeTemplateContract.validatePreset(component, (kind, url) -> { references.add(new Reference(kind, url)); return true; });
        verifyReferences(references);
        var preset = new CreativeTemplatePreset();
        preset.setName(input.name().strip());
        preset.setCategory(input.category().strip());
        preset.setDescription(input.description());
        preset.setComponentJson(component.toString());
        return Preset.from(presets.save(preset));
    }

    @Transactional
    public Preset updatePreset(Long id, PresetStatus input) {
        var preset = presets.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Preset not found"));
        preset.setFavorite(input.favorite());
        preset.setArchived(input.archived());
        return Preset.from(preset);
    }

    void verifyThumbnailReference(String url, String currentThumbnailUrl) {
        if (url != null && (CreativeTemplateContract.isBuiltInImage(url)
                || isSafeTemplateCover(url)
                || (currentThumbnailUrl != null && currentThumbnailUrl.equals(url) && isSafeExistingCover(url)))) {
            return;
        }
        verifyReferences(Set.of(new Reference("image", url)));
    }

    private static boolean isSafeTemplateCover(String url) {
        return !url.contains("..") && !url.contains("//") && SAFE_TEMPLATE_COVER.matcher(url).matches();
    }

    private static boolean isSafeExistingCover(String url) {
        return !url.contains("..") && !url.contains("//") && SAFE_EXISTING_COVER.matcher(url).matches();
    }

    void verifyReferences(Set<Reference> references) {
        var uploaded = references.stream()
                .filter(ref -> {
                    if ("image".equals(ref.kind()) && CreativeTemplateContract.isBuiltInImage(ref.url())) {
                        return false;
                    }
                    if ("audio".equals(ref.kind())) {
                        if (musicTracks != null) {
                            return !musicTracks.existsByFileUrl(ref.url());
                        }
                        return !CreativeTemplateContract.isBuiltInAudio(ref.url());
                    }
                    return true;
                })
                .collect(Collectors.toSet());
        if (uploaded.isEmpty()) return;
        var urls = uploaded.stream().map(Reference::url).collect(Collectors.toSet());
        var available = assets.findByFileUrlInAndArchivedFalseAndCommercialUseTrueAndRedistributionTrue(urls).stream()
                .map(asset -> new Reference(asset.getKind(), asset.getFileUrl()))
                .collect(Collectors.toSet());
        if (!available.containsAll(uploaded)) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "CREATIVE_ASSET_UNAVAILABLE", "Choose an available licensed asset from the library");
        }
    }

    record Reference(String kind, String url) { }
}
