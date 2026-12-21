package com.koupreng.backend.payment.infrastructure.webhook;

import com.koupreng.backend.payment.infrastructure.webhook.PaymentWebhookConfiguration.SigningKey;

import javax.crypto.Mac;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;

public final class PaymentWebhookSignature {
    private static final long TOLERANCE_SECONDS = 300;

    private PaymentWebhookSignature() { }

    static String sign(SigningKey key, String eventId, long timestamp, byte[] body) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(mac(key, eventId, timestamp, body));
    }

    /** Verify one key's signature against the exact request bytes before using the event ID. */
    public static boolean verify(SigningKey key, String eventId, long timestamp, byte[] body,
                                 String signature, Instant now) {
        long current = now.getEpochSecond();
        if (timestamp < current - TOLERANCE_SECONDS || timestamp > current + TOLERANCE_SECONDS
                || signature == null || signature.length() != 43) {
            return false;
        }
        try {
            return MessageDigest.isEqual(mac(key, eventId, timestamp, body), Base64.getUrlDecoder().decode(signature));
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

    private static byte[] mac(SigningKey key, String eventId, long timestamp, byte[] body) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(key.secret());
            mac.update(("v1." + key.id() + "." + eventId + "." + timestamp + ".").getBytes(StandardCharsets.US_ASCII));
            return mac.doFinal(body);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Webhook HMAC is unavailable", ex);
        }
    }
}
