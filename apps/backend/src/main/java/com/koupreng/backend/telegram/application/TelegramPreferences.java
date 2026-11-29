package com.koupreng.backend.telegram.application;

import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.koupreng.backend.shared.exception.ApiException;

@Service
public class TelegramPreferences {
    private final JdbcClient jdbc;
    public TelegramPreferences(JdbcClient jdbc) { this.jdbc = jdbc; }
    public record Preferences(String locale, String timezone, boolean publication, boolean rsvp,
            boolean payment, boolean countdown, boolean daily, LocalTime quietStart, LocalTime quietEnd) {}
    public Preferences account(long userId) {
        return jdbc.sql("SELECT * FROM telegram_account_preferences WHERE user_id = ?").param(userId)
                .query((rs, row) -> new Preferences(rs.getString("locale"), rs.getString("timezone"),
                        rs.getBoolean("publication_enabled"), rs.getBoolean("rsvp_enabled"), rs.getBoolean("payment_enabled"),
                        rs.getBoolean("countdown_enabled"), rs.getBoolean("daily_enabled"),
                        rs.getObject("quiet_start", LocalTime.class), rs.getObject("quiet_end", LocalTime.class)))
                .optional().orElse(new Preferences("km", "Asia/Phnom_Penh", true, true, true, true, true, null, null));
    }
    public String locale(String context, long telegramId, Long userId) {
        if (userId != null) return account(userId).locale();
        return jdbc.sql("SELECT locale FROM telegram_identity_preferences WHERE bot_context = ? AND telegram_user_id = ?")
                .param(context).param(telegramId).query(String.class).optional().orElse("km");
    }
    public boolean chosen(String context, long telegramId) {
        return jdbc.sql("SELECT language_chosen FROM telegram_identity_preferences WHERE bot_context = ? AND telegram_user_id = ?")
                .param(context).param(telegramId).query(Boolean.class).optional().orElse(false);
    }
    @Transactional
    public void language(String context, long telegramId, Long userId, String locale) {
        if (!List.of("km", "en").contains(locale)) throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid language");
        jdbc.sql("""
                INSERT INTO telegram_identity_preferences (bot_context, telegram_user_id, locale, language_chosen)
                VALUES (?, ?, ?, TRUE) ON DUPLICATE KEY UPDATE locale = VALUES(locale), language_chosen = TRUE
                """).param(context).param(telegramId).param(locale).update();
        if (userId != null) {
            jdbc.sql("""
                    INSERT INTO telegram_account_preferences (user_id, locale) VALUES (?, ?)
                    ON DUPLICATE KEY UPDATE locale = VALUES(locale)
                    """).param(userId).param(locale).update();
        }
    }
    /** Carry an explicitly chosen pre-link language into the existing account exactly once. */
    public void linked(String context, long telegramId, long userId) {
        if (chosen(context, telegramId)) language(context, telegramId, userId, locale(context, telegramId, null));
    }
    @Transactional
    public Preferences save(long userId, Preferences value) {
        validate(value);
        jdbc.sql("""
                INSERT INTO telegram_account_preferences
                (user_id, locale, timezone, publication_enabled, rsvp_enabled, payment_enabled, countdown_enabled, daily_enabled, quiet_start, quiet_end)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE locale=VALUES(locale), timezone=VALUES(timezone),
                publication_enabled=VALUES(publication_enabled), rsvp_enabled=VALUES(rsvp_enabled), payment_enabled=VALUES(payment_enabled),
                countdown_enabled=VALUES(countdown_enabled), daily_enabled=VALUES(daily_enabled), quiet_start=VALUES(quiet_start), quiet_end=VALUES(quiet_end)
                """).param(userId).param(value.locale()).param(value.timezone()).param(value.publication()).param(value.rsvp())
                .param(value.payment()).param(value.countdown()).param(value.daily()).param(value.quietStart()).param(value.quietEnd()).update();
        return account(userId);
    }
    public static void validate(Preferences value) {
        try {
            if (value == null || !List.of("km", "en").contains(value.locale())) throw new IllegalArgumentException();
            ZoneId.of(value.timezone());
            if ((value.quietStart() == null) != (value.quietEnd() == null)
                    || value.quietStart() != null && value.quietStart().equals(value.quietEnd())) throw new IllegalArgumentException();
        } catch (RuntimeException invalid) { throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid notification preferences"); }
    }
    public boolean enabled(long userId, String template) {
        var value = account(userId);
        return switch (template) {
            case "published" -> value.publication(); case "rsvp" -> value.rsvp();
            case "payment" -> value.payment(); case "countdown" -> value.countdown();
            case "daily" -> value.daily(); default -> true;
        };
    }
}
