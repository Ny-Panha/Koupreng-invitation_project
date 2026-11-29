package com.koupreng.backend.telegram.application;

import com.koupreng.backend.notification.infrastructure.TelegramUserBotProperties;
import com.koupreng.backend.shared.config.AppProperties;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.telegram.infrastructure.TelegramExperienceProperties;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TelegramMiniSessions {
    private final JdbcClient jdbc;
    private final TelegramAccounts accounts;
    private final TelegramPreferences preferences;
    private final TelegramUserBotProperties bot;
    private final TelegramExperienceProperties config;
    private final JwtEncoder encoder;
    private final String issuer;
    public TelegramMiniSessions(JdbcClient jdbc, TelegramAccounts accounts, TelegramPreferences preferences,
            TelegramUserBotProperties bot, TelegramExperienceProperties config, JwtEncoder encoder, AppProperties app) {
        this.jdbc=jdbc; this.accounts=accounts; this.preferences=preferences; this.bot=bot; this.config=config;
        this.encoder=encoder; this.issuer=app.getJwt().getIssuer();
    }
    public record Exchange(
            @io.swagger.v3.oas.annotations.media.Schema(accessMode=io.swagger.v3.oas.annotations.media.Schema.AccessMode.WRITE_ONLY,description="Raw signed Telegram Mini App initData; never log or persist it") String initData,
            @io.swagger.v3.oas.annotations.media.Schema(accessMode=io.swagger.v3.oas.annotations.media.Schema.AccessMode.WRITE_ONLY,description="Random per-client nonce for idempotent session exchange") String nonce) {}
    private record Session(String id, long userId, String nonce, Instant expires, boolean revoked) {}
    @Transactional
    public Map<String, Object> exchange(String context, Exchange request) {
        if (!config.enabled() || !config.miniEnabled()) throw new ApiException(HttpStatus.NOT_FOUND, "Mini Apps unavailable");
        if (!java.util.Set.of("USER", "ADMIN").contains(context) || request == null || request.nonce() == null
                || !request.nonce().matches("[A-Za-z0-9_-]{32,128}")) throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid session request");
        Instant now = Instant.now();
        var verified = TelegramInitDataVerifier.verify(request.initData(), context.equals("ADMIN") ? config.adminToken() : bot.token(), now, config.ttl());
        var account = accounts.require(context, verified.telegramId());
        String nonce = TelegramInitDataVerifier.digest(request.nonce());
        String sessionId = UUID.randomUUID().toString();
        Instant expires = now.plusSeconds(config.ttl()).truncatedTo(java.time.temporal.ChronoUnit.MICROS);
        try {
            jdbc.sql("""
                    INSERT INTO telegram_mini_sessions (session_id, bot_context, user_id, telegram_user_id, init_hash, client_nonce_hash, expires_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """).param(sessionId).param(context).param(account.userId()).param(verified.telegramId()).param(verified.hash())
                    .param(nonce).param(LocalDateTime.ofInstant(expires, ZoneOffset.UTC)).update();
        } catch (DuplicateKeyException replay) {
            var session = jdbc.sql("""
                    SELECT session_id, user_id, client_nonce_hash, expires_at, revoked FROM telegram_mini_sessions WHERE bot_context=? AND init_hash=?
                    """).param(context).param(verified.hash()).query((rs,n) -> new Session(rs.getString(1), rs.getLong(2), rs.getString(3),
                            rs.getObject(4, LocalDateTime.class).toInstant(ZoneOffset.UTC), rs.getBoolean(5))).single();
            if (session.revoked() || !session.expires().isAfter(now) || session.userId()!=account.userId() || !session.nonce().equals(nonce))
                throw new ApiException(HttpStatus.UNAUTHORIZED, "Telegram session has already been exchanged");
            sessionId=session.id(); expires=session.expires();
        }
        var claims = JwtClaimsSet.builder().issuer(issuer).subject(Long.toString(account.userId())).issuedAt(now).expiresAt(expires)
                .claim("token_version", account.tokenVersion()).claim("telegram_context", context).claim("telegram_session", sessionId).build();
        String token=encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).type("JWT").build(), claims)).getTokenValue();
        return Map.of("accessToken", token, "expiresAt", expires, "locale", preferences.account(account.userId()).locale(), "context", context);
    }
    public boolean active(String id, String context, String userId) {
        if (!config.enabled() || !config.miniEnabled()) return false;
        return jdbc.sql("""
                SELECT COUNT(*) FROM telegram_mini_sessions s JOIN users u ON u.user_id=s.user_id
                WHERE s.session_id=? AND s.bot_context=? AND s.user_id=? AND s.revoked=FALSE AND s.expires_at>UTC_TIMESTAMP(6)
                  AND u.status='ACTIVE' AND u.deleted=FALSE
                """).param(id).param(context).param(userId).query(Long.class).single() == 1;
    }
    public void revoke(long userId) {
        jdbc.sql("UPDATE telegram_mini_sessions SET revoked=TRUE WHERE user_id=?").param(userId).update();
    }
}
