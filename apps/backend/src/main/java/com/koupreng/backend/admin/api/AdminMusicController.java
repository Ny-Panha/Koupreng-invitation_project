package com.koupreng.backend.admin.api;

import com.koupreng.backend.music.api.dto.MusicTrackModels.ImportMusicUrlRequest;
import com.koupreng.backend.music.api.dto.MusicTrackModels.MusicTrackResponse;
import com.koupreng.backend.music.application.MusicTrackService;
import com.koupreng.backend.shared.response.ApiResponse;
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
@RequestMapping("/api/v1/admin/music")
@RequiredArgsConstructor
public class AdminMusicController {

    private final MusicTrackService musicTrackService;

    @GetMapping
    public ApiResponse<List<MusicTrackResponse>> listAdminMusicTracks() {
        return ApiResponse.success("Music tracks loaded", musicTrackService.listAll());
    }

    @PostMapping("/import-url")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<MusicTrackResponse> importMusicFromUrl(
            @Valid @RequestBody ImportMusicUrlRequest request,
            Authentication actor,
            HttpServletRequest httpRequest
    ) {
        return ApiResponse.success(
                "Music track downloaded and added",
                musicTrackService.importFromUrl(request, actor, httpRequest)
        );
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<MusicTrackResponse> uploadMusicTrack(
            @RequestPart("file") MultipartFile file,
            @RequestParam(required = false) String title,
            @RequestParam(required = false) String artist,
            @RequestParam(required = false) String description,
            Authentication actor,
            HttpServletRequest httpRequest
    ) {
        return ApiResponse.success(
                "Music track uploaded",
                musicTrackService.uploadTrack(file, title, artist, description, actor, httpRequest)
        );
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Map<String, Object>> deleteMusicTrack(
            @PathVariable Long id,
            Authentication actor,
            HttpServletRequest httpRequest
    ) {
        musicTrackService.deleteTrack(id, actor, httpRequest);
        return ApiResponse.success("Music track deleted", Map.of("id", id, "deleted", true));
    }
}
