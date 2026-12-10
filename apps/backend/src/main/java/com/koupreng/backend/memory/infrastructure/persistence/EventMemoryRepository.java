package com.koupreng.backend.memory.infrastructure.persistence;

import com.koupreng.backend.memory.domain.EventMemory;
import com.koupreng.backend.memory.domain.MemoryModerationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EventMemoryRepository extends JpaRepository<EventMemory, Long> {
    Page<EventMemory> findByInvitationIdAndModerationStatusOrderByCreatedAtDesc(
            Long invitationId, MemoryModerationStatus moderationStatus, Pageable pageable);

    Page<EventMemory> findByInvitationIdAndModerationStatusNotOrderByCreatedAtDesc(
            Long invitationId, MemoryModerationStatus excludedStatus, Pageable pageable);

    Optional<EventMemory> findByIdAndInvitationId(Long id, Long invitationId);

    long countByInvitationIdAndModerationStatus(Long invitationId, MemoryModerationStatus moderationStatus);

    long countByInvitationIdAndModerationStatusNot(Long invitationId, MemoryModerationStatus excludedStatus);

    List<EventMemory> findByInvitationIdOrderByCreatedAtDesc(Long invitationId);
}
