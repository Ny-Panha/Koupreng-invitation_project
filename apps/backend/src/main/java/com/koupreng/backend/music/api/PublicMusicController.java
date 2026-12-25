package com.koupreng.backend.music.api;

import com.koupreng.backend.music.api.dto.MusicTrackModels.MusicTrackResponse;
import com.koupreng.backend.music.application.MusicTrackService;
import com.koupreng.backend.shared.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/public/music")
@RequiredArgsConstructor
public class PublicMusicController {

    private final MusicTrackService musicTrackService;

    @GetMapping
    public ApiResponse<List<MusicTrackResponse>> listPublicMusicTracks() {
        return ApiResponse.success("Music tracks loaded", musicTrackService.listAll());
    }
}
