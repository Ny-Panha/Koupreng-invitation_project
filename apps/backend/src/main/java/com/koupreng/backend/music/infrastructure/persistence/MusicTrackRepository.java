package com.koupreng.backend.music.infrastructure.persistence;

import com.koupreng.backend.music.domain.MusicTrack;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MusicTrackRepository extends JpaRepository<MusicTrack, Long> {

    List<MusicTrack> findAllByOrderBySortOrderAscIdDesc();

    Optional<MusicTrack> findByTrackCode(String trackCode);

    boolean existsByTrackCode(String trackCode);

    boolean existsByFileUrl(String fileUrl);
}
