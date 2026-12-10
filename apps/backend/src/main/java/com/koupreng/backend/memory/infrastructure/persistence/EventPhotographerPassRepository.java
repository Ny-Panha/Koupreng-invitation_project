package com.koupreng.backend.memory.infrastructure.persistence;

import com.koupreng.backend.memory.domain.EventPhotographerPass;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EventPhotographerPassRepository extends JpaRepository<EventPhotographerPass, Long> {
    List<EventPhotographerPass> findByInvitationIdOrderByCreatedAtDesc(Long invitationId);
    Optional<EventPhotographerPass> findByIdAndInvitationId(Long id, Long invitationId);
    Optional<EventPhotographerPass> findByTokenHash(String tokenHash);
}
