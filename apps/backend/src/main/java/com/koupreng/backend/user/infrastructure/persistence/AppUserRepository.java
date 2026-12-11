package com.koupreng.backend.user.infrastructure.persistence;

import java.util.Optional;
import java.util.List;

import com.koupreng.backend.user.domain.AppUser;
import com.koupreng.backend.user.domain.Role;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from AppUser u where u.id = :userId")
    Optional<AppUser> findForUpdateById(@Param("userId") Long userId);

    Optional<AppUser> findByEmailIgnoreCase(String email);

    Optional<AppUser> findByPhone(String phone);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByPhone(String phone);

    long countByRole(Role role);

    List<AppUser> findByRole(Role role);

    long countByStatus(String status);

    List<AppUser> findAllByOrderByCreatedAtDesc();

    List<AppUser> findTop5ByOrderByCreatedAtDesc();

    @Query("""
            SELECT u FROM AppUser u
            WHERE u.deleted = false AND (:role IS NULL OR u.role = :role)
              AND (:status IS NULL OR u.status = :status)
              AND (:query IS NULL OR LOWER(u.fullName) LIKE :query ESCAPE '!'
                OR LOWER(u.email) LIKE :query ESCAPE '!' OR u.phone LIKE :query ESCAPE '!'
                OR CAST(u.id AS string) LIKE :query ESCAPE '!')
            """)
    Page<AppUser> findAdminDirectory(@Param("role") Role role, @Param("status") String status,
            @Param("query") String query, Pageable page);

    @Query("""
            SELECT COUNT(u) AS total,
              COALESCE(SUM(CASE WHEN u.status = 'ACTIVE' THEN 1 ELSE 0 END),0) AS active,
              COALESCE(SUM(CASE WHEN u.role IN (com.koupreng.backend.user.domain.Role.ADMIN,
                com.koupreng.backend.user.domain.Role.STAFF) THEN 1 ELSE 0 END),0) AS staff
            FROM AppUser u WHERE u.deleted = false
            """)
    DirectoryCounts directoryCounts();

    interface DirectoryCounts {
        long getTotal();
        long getActive();
        long getStaff();
    }

    @Query("select count(u) as total, coalesce(sum(case when upper(u.status) = 'ACTIVE' and length(u.status) = 6 then 1 else 0 end), 0) as active from AppUser u")
    DashboardCounts dashboardCounts();

    interface DashboardCounts {
        long getTotal();
        long getActive();
    }
}
