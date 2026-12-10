package com.koupreng.backend.welcome.infrastructure.persistence;

import com.koupreng.backend.welcome.domain.EventWelcomeQr;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface EventWelcomeQrRepository extends JpaRepository<EventWelcomeQr, Long> {
    Optional<EventWelcomeQr> findByWelcomeToken(String welcomeToken);
    boolean existsByWelcomeToken(String welcomeToken);
    void deleteByInvitationId(Long invitationId);
}
