package com.koupreng.backend.telegram.application;

import com.koupreng.backend.shared.exception.ApiException;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

@Service
public class TelegramAccounts {
    private final JdbcClient jdbc;
    private final java.util.Set<Long> operators;
    private final com.koupreng.backend.user.application.CurrentUserService users;
    public TelegramAccounts(JdbcClient jdbc, @Value("${TELEGRAM_ALLOWED_ADMIN_IDS:}") String allowedIds,
            com.koupreng.backend.user.application.CurrentUserService users) {
        this.jdbc = jdbc;
        this.users=users;
        this.operators = java.util.Arrays.stream(allowedIds.split(",")).map(String::strip).filter(v -> v.matches("[1-9][0-9]*"))
                .map(Long::valueOf).collect(java.util.stream.Collectors.toUnmodifiableSet());
    }
    public record Account(long userId, long telegramId, String name, String role, int tokenVersion) {}
    public Optional<Account> find(String context, long telegramId) {
        if (!java.util.Set.of("USER", "ADMIN").contains(context) || telegramId <= 0) return Optional.empty();
        var values = jdbc.sql("""
                SELECT DISTINCT u.user_id, u.full_name, u.role, u.token_version FROM users u
                WHERE u.status='ACTIVE' AND u.deleted=FALSE AND
                (EXISTS(SELECT 1 FROM telegram_owner_links l WHERE l.user_id=u.user_id AND l.telegram_user_id=?)
                 OR EXISTS(SELECT 1 FROM user_external_identities e WHERE e.user_id=u.user_id AND e.provider='TELEGRAM' AND e.provider_subject=?))
                """).param(telegramId).param(Long.toString(telegramId))
                .query((rs, n) -> new Account(rs.getLong(1), telegramId, rs.getString(2), rs.getString(3), rs.getInt(4))).list();
        if (values.size() != 1) return Optional.empty(); // Conflicting verified mappings fail closed.
        var account = values.getFirst();
        if (context.equals("ADMIN") && (!operators.contains(telegramId) || !account.role().equals("ADMIN"))) return Optional.empty();
        return Optional.of(account);
    }
    public Account require(String context, long telegramId) {
        return find(context, telegramId).orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "A verified linked account is required"));
    }
    public Account authenticated(String context,org.springframework.security.core.Authentication auth) {
        var user=users.currentUser(auth);
        if(!user.isActive()||user.isDeleted()||context.equals("ADMIN")&&!user.getRole().name().equals("ADMIN"))
            throw new ApiException(HttpStatus.FORBIDDEN,"Administrator account required");
        return new Account(user.getId(),0,user.getFullName(),user.getRole().name(),user.getTokenVersion());
    }
}
