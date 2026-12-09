package com.koupreng.backend.telegram.application;

import com.koupreng.backend.shared.exception.ApiException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.TreeMap;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.http.HttpStatus;
import tools.jackson.databind.json.JsonMapper;

/** Telegram's bot-specific HMAC algorithm; raw initData must never be logged. */
public final class TelegramInitDataVerifier {
    private TelegramInitDataVerifier() {}
    public record Verified(long telegramId, String hash) {}
    public static Verified verify(String raw, String token, Instant now, long maxAge) {
        try {
            if (raw == null || raw.length() > 16384 || raw.isBlank() || token == null || token.isBlank()) throw new IllegalArgumentException();
            var fields = new TreeMap<String, String>();
            for (String part : raw.split("&", -1)) {
                String[] pair = part.split("=", 2);
                if (pair.length != 2) throw new IllegalArgumentException();
                String key = URLDecoder.decode(pair[0], StandardCharsets.UTF_8);
                String value = URLDecoder.decode(pair[1], StandardCharsets.UTF_8);
                if (!key.matches("[a-z_]{1,64}") || value.indexOf('\n') >= 0 || value.indexOf('\r') >= 0
                        || value.indexOf('\uFFFD') >= 0 || fields.putIfAbsent(key, value) != null) throw new IllegalArgumentException();
            }
            String hash = fields.remove("hash");
            if (hash == null || !hash.matches("[0-9a-f]{64}")) throw new IllegalArgumentException();
            String check = fields.entrySet().stream().map(e -> e.getKey() + "=" + e.getValue())
                    .collect(java.util.stream.Collectors.joining("\n"));
            byte[] key = hmac("WebAppData".getBytes(StandardCharsets.UTF_8), token);
            if (!MessageDigest.isEqual(HexFormat.of().parseHex(hash), hmac(key, check))) throw new IllegalArgumentException();
            long date = Long.parseLong(fields.get("auth_date"));
            if (date > now.getEpochSecond() + 30 || date < now.getEpochSecond() - maxAge) throw new IllegalArgumentException();
            var user = JsonMapper.builder().build().readTree(fields.get("user"));
            long id = user.path("id").asLong(0);
            if (id <= 0 || id > 4503599627370495L || user.path("is_bot").asBoolean(false)) throw new IllegalArgumentException();
            return new Verified(id, hash);
        } catch (RuntimeException invalid) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Telegram session could not be verified");
        }
    }
    private static byte[] hmac(byte[] key, String value) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256"); mac.init(new SecretKeySpec(key, "HmacSHA256"));
            return mac.doFinal(value.getBytes(StandardCharsets.UTF_8));
        } catch (java.security.GeneralSecurityException impossible) { throw new IllegalStateException(impossible); }
    }
    public static String digest(String value) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))); }
        catch (java.security.NoSuchAlgorithmException impossible) { throw new IllegalStateException(impossible); }
    }
}
