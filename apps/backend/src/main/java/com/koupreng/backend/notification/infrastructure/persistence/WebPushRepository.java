package com.koupreng.backend.notification.infrastructure.persistence;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public class WebPushRepository {
    public record Device(String id, String audience, String language, byte[] encrypted) { }
    public record Delivery(long notificationId, String deviceId, int attempts) { }

    private static final String ELIGIBLE = """
            s.revoked_at IS NULL AND u.status='ACTIVE' AND u.deleted=FALSE AND u.token_version=s.token_version
            AND (s.audience='user' OR u.role='ADMIN')
            """;
    private static final String CATEGORY = """
            CASE
              WHEN s.audience='user' AND n.user_id=s.user_id AND n.type='RSVP_RECEIVED' THEN 1
              WHEN s.audience='user' AND n.user_id=s.user_id AND n.type='PAYMENT_CONFIRMED' THEN 2
              WHEN s.audience='user' AND n.user_id=s.user_id AND n.type='INVITATION_SENT' AND n.status='FAILED' THEN 4
              WHEN s.audience='user' AND n.user_id=s.user_id AND n.payment_delivery_key LIKE 'owner:countdown:%' THEN 8
              WHEN s.audience='user' AND n.user_id=s.user_id AND n.payment_delivery_key LIKE 'owner:rsvp-daily:%' THEN 16
              WHEN s.audience='admin' AND n.payment_delivery_key LIKE 'template-review:%' THEN 1
              WHEN s.audience='admin' AND n.type='INVITATION_SENT' AND n.status='FAILED' THEN 2
              WHEN s.audience='admin' AND n.user_id=s.user_id AND n.channel='SYSTEM'
                      AND n.type IN ('SYSTEM_ALERT','ADMIN_NOTICE') THEN 4
              ELSE 0
            END
            """;
    private static final String DEVICE_COLUMNS = "s.id, s.audience, s.language, s.encrypted_subscription AS encrypted";
    private final JdbcClient jdbc;

    public WebPushRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public void lockAccount(long userId) {
        jdbc.sql("SELECT user_id FROM users WHERE user_id=:user FOR UPDATE")
                .param("user", userId).query(Long.class).single();
    }

    public boolean enroll(String id, String hash, long userId, long tokenVersion, String audience,
                          byte[] encrypted, int categories, String language) {
        jdbc.sql("""
                INSERT INTO web_push_subscriptions
                (id, endpoint_hash, user_id, token_version, audience, encrypted_subscription,
                 category_mask, language, created_at, last_seen_at)
                SELECT :id, :hash, :user, :version, :audience, :encrypted, :categories, :language,
                       CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6)
                WHERE (SELECT COUNT(*) FROM web_push_subscriptions
                       WHERE user_id=:user AND audience=:audience AND token_version=:version
                         AND revoked_at IS NULL) < 12
                ON DUPLICATE KEY UPDATE id=web_push_subscriptions.id
                """).param("id", id).param("hash", hash).param("user", userId).param("version", tokenVersion)
                .param("audience", audience).param("encrypted", encrypted).param("categories", categories)
                .param("language", language).update();
        return device(userId, audience, id).isPresent();
    }

    public Optional<Device> device(long userId, String audience, String id) {
        return jdbc.sql("SELECT " + DEVICE_COLUMNS + """
                 FROM web_push_subscriptions s JOIN users u ON u.user_id=s.user_id
                 WHERE s.user_id=:user AND s.audience=:audience AND s.id=:id AND
                """ + ELIGIBLE)
                .param("user", userId).param("audience", audience).param("id", id).query(Device.class).optional();
    }

    public Optional<Integer> preferences(long userId, String audience, String id) {
        return jdbc.sql("""
                SELECT s.category_mask FROM web_push_subscriptions s JOIN users u ON u.user_id=s.user_id
                WHERE s.user_id=:user AND s.audience=:audience AND s.id=:id AND
                """ + ELIGIBLE).param("user", userId).param("audience", audience).param("id", id)
                .query(Integer.class).optional();
    }

    public void changePreferences(String id, int categories, String language) {
        jdbc.sql("""
                UPDATE web_push_subscriptions SET category_mask=:categories, language=:language,
                       last_seen_at=CURRENT_TIMESTAMP(6) WHERE id=:id AND revoked_at IS NULL
                """).param("categories", categories).param("language", language).param("id", id).update();
    }

    public void revoke(String id, long userId, String audience) {
        jdbc.sql("""
                UPDATE web_push_subscriptions SET revoked_at=CURRENT_TIMESTAMP(6), encrypted_subscription=X''
                WHERE id=:id AND user_id=:user AND audience=:audience AND revoked_at IS NULL
                """).param("id", id).param("user", userId).param("audience", audience).update();
    }

    public void revokeExpired(Device device) {
        jdbc.sql("""
                UPDATE web_push_subscriptions SET revoked_at=CURRENT_TIMESTAMP(6), encrypted_subscription=X''
                WHERE id=:id AND revoked_at IS NULL
                """).param("id", device.id()).update();
    }

    public boolean reserveTest(String id, long userId) {
        var recent = jdbc.sql("""
                SELECT COUNT(*) FROM web_push_subscriptions WHERE user_id=:user
                AND last_test_at > CURRENT_TIMESTAMP(6) - INTERVAL 1 MINUTE
                """).param("user", userId).query(Long.class).single();
        return recent == 0 && jdbc.sql("""
                UPDATE web_push_subscriptions SET last_test_at=CURRENT_TIMESTAMP(6)
                WHERE id=:id AND revoked_at IS NULL
                """).param("id", id).update() == 1;
    }

    public void enqueueRecentNotifications() {
        jdbc.sql("""
                INSERT INTO web_push_deliveries (notification_id, subscription_id, next_attempt_at, expires_at)
                SELECT n.notification_id, s.id, CURRENT_TIMESTAMP(6), n.created_at + INTERVAL 15 MINUTE
                FROM notifications n
                JOIN web_push_subscriptions s ON s.created_at <= n.created_at
                JOIN users u ON u.user_id=s.user_id
                LEFT JOIN web_push_deliveries d ON d.notification_id=n.notification_id AND d.subscription_id=s.id
                WHERE n.created_at > CURRENT_TIMESTAMP(6) - INTERVAL 15 MINUTE AND n.read_at IS NULL
                  AND d.notification_id IS NULL AND
                """ + ELIGIBLE + " AND (s.category_mask & (" + CATEGORY + """
                )) <> 0
                ORDER BY n.notification_id, s.id LIMIT 200
                ON DUPLICATE KEY UPDATE attempts=web_push_deliveries.attempts
                """).update();
    }

    public List<Delivery> due() {
        return jdbc.sql("""
                SELECT notification_id, subscription_id AS device_id, attempts FROM web_push_deliveries
                WHERE finished_at IS NULL AND next_attempt_at <= CURRENT_TIMESTAMP(6)
                  AND expires_at > CURRENT_TIMESTAMP(6) ORDER BY next_attempt_at LIMIT 20
                """).query(Delivery.class).list();
    }

    public boolean claim(Delivery delivery) {
        return jdbc.sql("""
                UPDATE web_push_deliveries SET attempts=attempts+1,
                       next_attempt_at=CURRENT_TIMESTAMP(6) + INTERVAL 90 SECOND
                WHERE notification_id=:notification AND subscription_id=:device AND attempts=:attempts
                  AND finished_at IS NULL AND next_attempt_at <= CURRENT_TIMESTAMP(6)
                """).param("notification", delivery.notificationId()).param("device", delivery.deviceId())
                .param("attempts", delivery.attempts()).update() == 1;
    }

    public Optional<Device> eligibleDevice(Delivery delivery) {
        return jdbc.sql("SELECT " + DEVICE_COLUMNS + """
                 FROM web_push_subscriptions s JOIN users u ON u.user_id=s.user_id
                 JOIN notifications n ON n.notification_id=:notification
                 WHERE s.id=:device AND n.read_at IS NULL AND
                """ + ELIGIBLE + " AND (s.category_mask & (" + CATEGORY + ")) <> 0")
                .param("notification", delivery.notificationId()).param("device", delivery.deviceId())
                .query(Device.class).optional();
    }

    public void complete(Delivery delivery, int retrySeconds) {
        jdbc.sql("""
                UPDATE web_push_deliveries SET
                  finished_at=IF(:retry=0,CURRENT_TIMESTAMP(6),NULL),
                  next_attempt_at=TIMESTAMPADD(SECOND,:retry,CURRENT_TIMESTAMP(6))
                WHERE notification_id=:notification AND subscription_id=:device AND attempts=:attempt
                """).param("retry", retrySeconds).param("notification", delivery.notificationId())
                .param("device", delivery.deviceId()).param("attempt", delivery.attempts() + 1).update();
    }

    public void purge() {
        jdbc.sql("DELETE FROM web_push_deliveries WHERE expires_at < CURRENT_TIMESTAMP(6) - INTERVAL 1 DAY LIMIT 1000").update();
        jdbc.sql("""
                DELETE FROM web_push_subscriptions WHERE id IN (
                  SELECT id FROM (
                    SELECT s.id FROM web_push_subscriptions s JOIN users u ON u.user_id=s.user_id
                    WHERE s.revoked_at < CURRENT_TIMESTAMP(6) - INTERVAL 1 DAY
                       OR s.last_seen_at < CURRENT_TIMESTAMP(6) - INTERVAL 90 DAY
                       OR u.token_version<>s.token_version OR u.status<>'ACTIVE' OR u.deleted=TRUE
                       OR (s.audience='admin' AND u.role<>'ADMIN')
                    LIMIT 200
                  ) expired
                )
                """).update();
    }
}
