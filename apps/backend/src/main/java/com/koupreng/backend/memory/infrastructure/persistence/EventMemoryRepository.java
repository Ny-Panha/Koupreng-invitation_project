package com.koupreng.backend.memory.infrastructure.persistence;

import com.koupreng.backend.memory.domain.EventMemory;
import com.koupreng.backend.memory.domain.MemoryModerationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface EventMemoryRepository extends JpaRepository<EventMemory, Long> {
    Page<EventMemory> findByInvitationIdAndModerationStatusOrderByDisplayOrderAscCreatedAtDescIdDesc(
            Long invitationId, MemoryModerationStatus moderationStatus, Pageable pageable);

    Page<EventMemory> findByInvitationIdAndModerationStatusNotOrderByDisplayOrderAscCreatedAtDescIdDesc(
            Long invitationId, MemoryModerationStatus excludedStatus, Pageable pageable);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update EventMemory m set m.albumName = :albumName, m.caption = :caption,
              m.displayOrder = :displayOrder, m.updatedAt = :updatedAt
            where m.id = :id and m.invitation.id = :invitationId and m.moderationStatus <> :removed
            """)
    int updateMetadata(@Param("invitationId") Long invitationId, @Param("id") Long id,
                       @Param("albumName") String albumName, @Param("caption") String caption,
                       @Param("displayOrder") int displayOrder, @Param("updatedAt") java.time.Instant updatedAt,
                       @Param("removed") MemoryModerationStatus removed);

    Optional<EventMemory> findByIdAndInvitationId(Long id, Long invitationId);

    long countByInvitationIdAndModerationStatus(Long invitationId, MemoryModerationStatus moderationStatus);

    long countByInvitationIdAndModerationStatusNot(Long invitationId, MemoryModerationStatus excludedStatus);

    List<EventMemory> findByInvitationIdOrderByCreatedAtDesc(Long invitationId);
}
