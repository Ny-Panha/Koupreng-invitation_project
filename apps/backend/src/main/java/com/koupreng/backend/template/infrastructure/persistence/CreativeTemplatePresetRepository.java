package com.koupreng.backend.template.infrastructure.persistence;

import com.koupreng.backend.template.domain.CreativeTemplatePreset;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CreativeTemplatePresetRepository extends JpaRepository<CreativeTemplatePreset, Long> {
    List<CreativeTemplatePreset> findTop200ByArchivedFalseOrderByIdDesc();
}
