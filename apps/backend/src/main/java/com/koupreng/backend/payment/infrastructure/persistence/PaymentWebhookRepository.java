package com.koupreng.backend.payment.infrastructure.persistence;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.nio.charset.StandardCharsets;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public class PaymentWebhookRepository {
    private final JdbcClient jdbc;

    public PaymentWebhookRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public long enqueue(String eventId, String receiverKey, String paymentId, String eventType,
                        String body, boolean livemode, Instant now) {
        jdbc.sql("""
                INSERT INTO payment_webhook_outbox (event_id, receiver_key, payment_id, event_type, event_body,
                    livemode, status, created_at, updated_at, next_attempt_at)
                VALUES (:event, :receiver, :payment, :type, :body, :livemode, 'PENDING', :now, :now, :now)
                ON DUPLICATE KEY UPDATE id = id
                """)
                .param("event", eventId).param("receiver", receiverKey).param("payment", paymentId)
                .param("type", eventType).param("body", body).param("livemode", livemode)
                .param("now", Timestamp.from(now)).update();
        return jdbc.sql("""
                SELECT id FROM payment_webhook_outbox
                WHERE receiver_key = :receiver AND payment_id = :payment AND event_type = :type
                FOR UPDATE
                """)
                .param("receiver", receiverKey).param("payment", paymentId).param("type", eventType)
                .query(Long.class).single();
    }

    public Optional<Work> claim(String receiverKey, Instant now, Instant leaseUntil, int maxAttempts) {
        var selected = jdbc.sql("""
                SELECT id, event_id, event_body, status, attempt_count, cycle_attempt_count
                FROM payment_webhook_outbox
                WHERE receiver_key = :receiver AND status IN ('PENDING', 'IN_FLIGHT') AND next_attempt_at <= :now
                ORDER BY next_attempt_at, id
                LIMIT 1 FOR UPDATE SKIP LOCKED
                """)
                .param("receiver", receiverKey).param("now", Timestamp.from(now))
                .query((rs, row) -> new Work(rs.getLong("id"), rs.getString("event_id"),
                        rs.getString("event_body").getBytes(StandardCharsets.UTF_8), rs.getString("status"),
                        rs.getInt("attempt_count"), rs.getInt("cycle_attempt_count"))).optional();
        if (selected.isEmpty()) {
            return Optional.empty();
        }

        Work delivery = selected.get();
        if (delivery.status().equals("IN_FLIGHT")) {
            completeAttempt(delivery.id(), delivery.attempt(), "LEASE_EXPIRED", null, now);
        }
        if (delivery.cycleAttempt() >= maxAttempts) {
            updateDelivery(delivery.id(), "DEAD", null, now);
            return Optional.empty();
        }

        Work claimed = new Work(delivery.id(), delivery.eventId(), delivery.body(), "IN_FLIGHT",
                delivery.attempt() + 1, delivery.cycleAttempt() + 1);
        jdbc.sql("""
                UPDATE payment_webhook_outbox
                SET status = 'IN_FLIGHT', attempt_count = :attempt, cycle_attempt_count = :cycle,
                    next_attempt_at = :lease, updated_at = :now
                WHERE id = :id
                """)
                .param("attempt", claimed.attempt()).param("cycle", claimed.cycleAttempt())
                .param("lease", Timestamp.from(leaseUntil)).param("now", Timestamp.from(now))
                .param("id", claimed.id()).update();
        jdbc.sql("""
                INSERT INTO payment_webhook_attempts (delivery_id, attempt_no, started_at, outcome)
                VALUES (:id, :attempt, :now, 'IN_FLIGHT')
                """)
                .param("id", claimed.id()).param("attempt", claimed.attempt()).param("now", Timestamp.from(now)).update();
        return Optional.of(claimed);
    }

    public void finish(Work work, String status, Instant nextAttempt, String outcome, Integer httpStatus, Instant now) {
        // The attempt number fences a worker that returns after another instance has reclaimed its lease.
        int changed = jdbc.sql("""
                UPDATE payment_webhook_outbox SET status = :status, next_attempt_at = :next, updated_at = :now
                WHERE id = :id AND status = 'IN_FLIGHT' AND attempt_count = :attempt
                """)
                .param("status", status).param("next", timestamp(nextAttempt)).param("now", Timestamp.from(now))
                .param("id", work.id()).param("attempt", work.attempt()).update();
        if (changed == 1) {
            completeAttempt(work.id(), work.attempt(), outcome, httpStatus, now);
        }
    }

    public boolean retry(long id, String receiverKey, Instant now) {
        return jdbc.sql("""
                UPDATE payment_webhook_outbox
                SET status = 'PENDING', cycle_attempt_count = 0, next_attempt_at = :now, updated_at = :now
                WHERE id = :id AND receiver_key = :receiver AND status = 'DEAD'
                """)
                .param("id", id).param("receiver", receiverKey).param("now", Timestamp.from(now)).update() == 1;
    }

    public List<Delivery> list(long beforeId, int limit) {
        return jdbc.sql("""
                SELECT id, event_id, receiver_key, payment_id, event_type, livemode, status, attempt_count,
                    next_attempt_at, created_at, updated_at
                FROM payment_webhook_outbox WHERE id < :before ORDER BY id DESC LIMIT :limit
                """)
                .param("before", beforeId).param("limit", limit)
                .query((rs, row) -> new Delivery(rs.getLong("id"), rs.getString("event_id"), rs.getString("receiver_key"),
                        rs.getString("payment_id"), rs.getString("event_type"), rs.getBoolean("livemode"),
                        rs.getString("status"), rs.getInt("attempt_count"), instant(rs, "next_attempt_at"),
                        instant(rs, "created_at"), instant(rs, "updated_at"))).list();
    }

    public List<Attempt> attempts(long id, int beforeAttempt, int limit) {
        return jdbc.sql("""
                SELECT attempt_no, started_at, finished_at, outcome, http_status
                FROM payment_webhook_attempts WHERE delivery_id = :id AND attempt_no < :before
                ORDER BY attempt_no DESC LIMIT :limit
                """)
                .param("id", id).param("before", beforeAttempt).param("limit", limit)
                .query((rs, row) -> new Attempt(rs.getInt("attempt_no"), instant(rs, "started_at"),
                        instant(rs, "finished_at"), rs.getString("outcome"), rs.getObject("http_status", Integer.class))).list();
    }

    private void updateDelivery(long id, String status, Instant nextAttempt, Instant now) {
        jdbc.sql("""
                UPDATE payment_webhook_outbox SET status = :status, next_attempt_at = :next, updated_at = :now
                WHERE id = :id
                """)
                .param("status", status).param("next", timestamp(nextAttempt)).param("now", Timestamp.from(now))
                .param("id", id).update();
    }

    private void completeAttempt(long id, int attempt, String outcome, Integer httpStatus, Instant now) {
        jdbc.sql("""
                UPDATE payment_webhook_attempts SET outcome = :outcome, http_status = :http, finished_at = :now
                WHERE delivery_id = :id AND attempt_no = :attempt
                """)
                .param("outcome", outcome).param("http", httpStatus).param("now", Timestamp.from(now))
                .param("id", id).param("attempt", attempt).update();
    }

    private static Timestamp timestamp(Instant time) {
        return time == null ? null : Timestamp.from(time);
    }

    private static Instant instant(ResultSet rs, String column) throws SQLException {
        Timestamp timestamp = rs.getTimestamp(column);
        return timestamp == null ? null : timestamp.toInstant();
    }

    public record Work(long id, String eventId, byte[] body, String status, int attempt, int cycleAttempt) { }

    public record Delivery(long id, String eventId, String receiverKey, String paymentId, String type, boolean livemode,
                           String status, int attempts, Instant nextAttemptAt, Instant createdAt, Instant updatedAt) { }

    public record Attempt(int number, Instant startedAt, Instant finishedAt, String outcome, Integer httpStatus) { }
}
