package com.koupreng.backend.template.infrastructure.persistence;

import com.koupreng.backend.template.domain.CreativeTemplateVersion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CreativeTemplateVersionRepository extends JpaRepository<CreativeTemplateVersion, Long> {
    List<CreativeTemplateVersion> findByTemplateIdOrderByVersionNumberDesc(Long templateId);
    Optional<CreativeTemplateVersion> findFirstByTemplateIdOrderByVersionNumberDesc(Long templateId);
    Optional<CreativeTemplateVersion> findByIdAndTemplateId(Long id, Long templateId);
}
