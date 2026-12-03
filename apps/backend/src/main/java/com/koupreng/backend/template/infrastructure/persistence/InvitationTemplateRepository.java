package com.koupreng.backend.template.infrastructure.persistence;

import com.koupreng.backend.template.domain.InvitationTemplate;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface InvitationTemplateRepository extends JpaRepository<InvitationTemplate, Long> {

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = {"supportedEventTypes", "supportedLanguages", "creativeActiveVersion"})
    List<InvitationTemplate> findAllByOrderByCreatedAtDesc();

    List<InvitationTemplate> findAllByCodeIgnoreCaseOrderByCreatedAtDesc(String code);

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = {"supportedEventTypes", "supportedLanguages", "creativeActiveVersion"})
    List<InvitationTemplate> findAllByStatusIgnoreCaseOrderBySortOrderAscCreatedAtDesc(String status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from InvitationTemplate t where t.id = :id")
    Optional<InvitationTemplate> findForUpdate(Long id);

    List<InvitationTemplate> findAllByCodeIgnoreCaseAndStatusIgnoreCaseOrderBySortOrderAscCreatedAtDesc(String code, String status);

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = {"supportedEventTypes", "supportedLanguages", "creativeActiveVersion"})
    Optional<InvitationTemplate> findByIdAndStatusIgnoreCase(Long id, String status);

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = {"supportedEventTypes", "supportedLanguages", "creativeActiveVersion"})
    Optional<InvitationTemplate> findByCodeIgnoreCaseAndStatusIgnoreCase(String code, String status);

    long countByStatusIgnoreCase(String status);

    long countByIsPremiumTrue();

    @Query("""
            select count(t) as total,
              coalesce(sum(case when upper(trim(t.status)) = 'ACTIVE' then 1 else 0 end), 0) as active,
              coalesce(sum(case when t.isPremium = true then 1 else 0 end), 0) as premium
            from InvitationTemplate t
            """)
    DashboardCounts dashboardCounts();

    interface DashboardCounts {
        long getTotal();
        long getActive();
        long getPremium();
    }
}
