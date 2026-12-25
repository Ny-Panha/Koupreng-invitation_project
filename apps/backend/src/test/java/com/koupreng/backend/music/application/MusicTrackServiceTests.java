package com.koupreng.backend.music.application;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.koupreng.backend.audit.application.AuditLogService;
import com.koupreng.backend.media.application.port.StorageService;
import com.koupreng.backend.media.application.port.StorageUploadResult;
import com.koupreng.backend.media.domain.MediaType;
import com.koupreng.backend.music.api.dto.MusicTrackModels.ImportMusicUrlRequest;
import com.koupreng.backend.music.domain.MusicTrack;
import com.koupreng.backend.music.infrastructure.persistence.MusicTrackRepository;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.shared.security.ApiSecurityProperties;
import com.koupreng.backend.shared.security.FileUploadValidator;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class MusicTrackServiceTests {

    private static final byte[] VALID_MP3_BYTES = new byte[]{'I', 'D', '3', 0x03, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0x02};

    @Test
    void downloaderRejectsUnsafeSchemesAndPrivateOrLocalHosts() {
        var downloader = new MusicUrlDownloader(new ObjectMapper(), "yt-dlp", 30);

        for (String blockedUrl : List.of(
                "file:///etc/passwd",
                "ftp://example.com/song.mp3",
                "javascript:alert(1)",
                "http://localhost:8080/song.mp3",
                "http://127.0.0.1/song.mp3",
                "http://169.254.169.254/latest/meta-data/",
                "http://192.168.1.10/song.mp3",
                "http://10.0.0.1/song.mp3",
                "https://user:pass@example.com/song.mp3"
        )) {
            assertThatThrownBy(() -> downloader.validateSafePublicUrl(blockedUrl))
                    .as("Expected SSRF/scheme guard to reject %s", blockedUrl)
                    .isInstanceOfSatisfying(ApiException.class, ex ->
                            assertThat(ex.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
        }
    }

    @Test
    void importFromUrlDownloadsValidatesStoresAndPersistsTrack(@TempDir Path tempDir) {
        var repo = mock(MusicTrackRepository.class);
        var storage = mock(StorageService.class);
        var downloader = mock(MusicUrlDownloader.class);
        var audit = mock(AuditLogService.class);
        var validator = new FileUploadValidator(new ApiSecurityProperties());

        when(downloader.download("https://youtu.be/abc123")).thenReturn(new MusicUrlDownloader.DownloadedAudio(
                VALID_MP3_BYTES,
                "Soriya.mp3",
                "audio/mpeg",
                "សូរិយា",
                "All3rgy & Jenna Norodom",
                "6:41"
        ));
        when(storage.upload(any(), eq(MediaType.BACKGROUND_MUSIC), eq(0L))).thenReturn(
                new StorageUploadResult(
                        "/uploads/invitations/0/background_music/track-1.mp3",
                        "invitations/0/background_music/track-1.mp3",
                        "local"
                )
        );
        when(repo.existsByTrackCode(any())).thenReturn(false);
        when(repo.saveAndFlush(any(MusicTrack.class))).thenAnswer(inv -> {
            MusicTrack entity = inv.getArgument(0);
            entity.setId(42L);
            return entity;
        });

        var service = new MusicTrackService(repo, storage, validator, downloader, audit, tempDir.toString());
        var response = service.importFromUrl(new ImportMusicUrlRequest("https://youtu.be/abc123", null, null, null), null, null);

        assertThat(response.id()).isEqualTo(42L);
        assertThat(response.title()).isEqualTo("សូរិយា");
        assertThat(response.artist()).isEqualTo("All3rgy & Jenna Norodom");
        assertThat(response.duration()).isEqualTo("6:41");
        assertThat(response.fileUrl()).isEqualTo("/uploads/invitations/0/background_music/track-1.mp3");
        assertThat(response.sourceUrl()).isEqualTo("https://youtu.be/abc123");
        assertThat(response.storageProvider()).isEqualTo("local");

        ArgumentCaptor<MusicTrack> captor = ArgumentCaptor.forClass(MusicTrack.class);
        verify(repo).saveAndFlush(captor.capture());
        assertThat(captor.getValue().getSortOrder()).isZero();
    }

    @Test
    void deleteTrackHardDeletesDbRecordAndPhysicallyRemovesLocalOrStaticAudioFile(@TempDir Path tempDir) throws Exception {
        var repo = mock(MusicTrackRepository.class);
        var storage = mock(StorageService.class);
        var downloader = mock(MusicUrlDownloader.class);
        var audit = mock(AuditLogService.class);
        var validator = new FileUploadValidator(new ApiSecurityProperties());

        // 1. Delete uploaded/downloaded track -> deletes from DB and calls StorageService.delete
        MusicTrack storedTrack = new MusicTrack();
        storedTrack.setId(10L);
        storedTrack.setTrackCode("downloaded-hit");
        storedTrack.setTitle("Downloaded Hit");
        storedTrack.setStorageProvider("local");
        storedTrack.setStorageKey("invitations/0/background_music/abc.mp3");
        storedTrack.setFileUrl("/uploads/invitations/0/background_music/abc.mp3");
        when(repo.findById(10L)).thenReturn(Optional.of(storedTrack));

        var service = new MusicTrackService(repo, storage, validator, downloader, audit, tempDir.toString());
        service.deleteTrack(10L, null, null);

        verify(repo).delete(storedTrack);
        verify(repo).flush();
        verify(storage).delete("invitations/0/background_music/abc.mp3", MediaType.BACKGROUND_MUSIC);

        // 2. Delete static seeded track -> deletes from DB and removes physical static file
        Path staticFile = tempDir.resolve("sample-seeded.mp3");
        Files.write(staticFile, VALID_MP3_BYTES);
        assertThat(Files.exists(staticFile)).isTrue();

        MusicTrack staticTrack = new MusicTrack();
        staticTrack.setId(11L);
        staticTrack.setTrackCode("sample-seeded");
        staticTrack.setTitle("Sample Seeded");
        staticTrack.setStorageProvider("static");
        staticTrack.setStorageKey("sample-seeded.mp3");
        staticTrack.setFileUrl("/music/sample-seeded.mp3");
        when(repo.findById(11L)).thenReturn(Optional.of(staticTrack));

        service.deleteTrack(11L, null, null);

        verify(repo).delete(staticTrack);
        assertThat(Files.exists(staticFile)).isFalse();

        // 3. Path traversal in static key is safely ignored
        Path outside = tempDir.resolveSibling("must-not-delete.mp3");
        Files.write(outside, VALID_MP3_BYTES);
        try {
            service.deleteStaticMusicFile("../must-not-delete.mp3");
            assertThat(Files.exists(outside)).isTrue();
        } finally {
            Files.deleteIfExists(outside);
        }
    }
}
