package com.koupreng.backend.admin.infrastructure.persistence;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AdminIdempotencyRepository extends JpaRepository<AdminIdempotencyRecord, Long> {
    Optional<AdminIdempotencyRecord> findByScopeAndIdempotencyKey(String scope, String idempotencyKey);
}
