package com.koupreng.backend.template.infrastructure.persistence;

import com.koupreng.backend.template.domain.CreativeTemplateAsset;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CreativeTemplateAssetRepository extends JpaRepository<CreativeTemplateAsset, Long> {
    List<CreativeTemplateAsset> findTop200ByArchivedFalseOrderByIdDesc();
    List<CreativeTemplateAsset> findByFileUrlInAndArchivedFalseAndCommercialUseTrueAndRedistributionTrue(Iterable<String> urls);
}
