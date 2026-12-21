package com.koupreng.backend.payment.infrastructure.webhook;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;

class PaymentWebhookSecurityTests {
    private static final String ENDPOINT = "https://hooks.example.com/payments";
    private static final String EVENT = "00000000-0000-0000-0000-000000000013";
    private static final long TIME = 1797044400L;
    // Publicly reproducible HMAC fixture; not a deployment secret.

    @Test
    void defaultOffUsesNoReceiver() {
        var configuration = new PaymentWebhookConfiguration(false, "", "", "", "", "", "");
        assertTrue(configuration.receiver().isEmpty());
    }

    @ParameterizedTest
    @ValueSource(strings = {"http://hooks.example.com/payments", "https://127.0.0.1/hook", "https://myhost/hook",
            "https://hooks.example.com:444/payments", "https://user@hooks.example.com/payments",
            "https://hooks.example.com/payments?destination=x", "https://hooks.example.com/payments#fragment",
            "https://hooks.example.com/a/../payments"})
    void rejectsIneligibleDestinations(String endpoint) {
        assertThrows(IllegalArgumentException.class, () -> configure(endpoint, "8.8.8.8"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"0.0.0.0", "127.0.0.1", "10.0.0.1", "100.64.0.1", "169.254.169.254", "172.31.0.1",
            "192.168.1.1", "192.0.2.1", "198.19.0.1", "203.0.113.1", "224.0.0.1", "168.63.129.16", "[::1]"})
    void rejectsNonPublicOrUnpinnableIpv4(String ip) {
        assertThrows(IllegalArgumentException.class, () -> configure(ENDPOINT, ip));
    }

    @Test
    void permitsOnlyTheConfiguredDnsNameAndPinnedIp() throws Exception {
        var receiver = configure(ENDPOINT, "8.8.8.8");
        assertEquals("8.8.8.8", receiver.resolve("hooks.example.com").getHostAddress());
        assertThrows(UnknownHostException.class, () -> receiver.resolve("other.example.com"));
        assertNotEquals(receiver.key(), configure("https://hooks.example.com/other", "8.8.8.8").key());
    }

    @Test
    void signsExactBytesAndRejectsAChangedEventBodyTimestampOrId() {
        var key = configure(ENDPOINT, "8.8.8.8").keys().getFirst();
        byte[] body = "{}".getBytes(StandardCharsets.UTF_8);
        Instant now = Instant.ofEpochSecond(TIME);
        String signature = PaymentWebhookSignature.sign(key, EVENT, TIME, body);
        assertEquals("5aVFu-_3cZK5jZkYr5QkIUNjU4Y_XSp8ntFo-Sz1WF4", signature);
        assertTrue(PaymentWebhookSignature.verify(key, EVENT, TIME, body, signature, now));
        assertFalse(PaymentWebhookSignature.verify(key, EVENT, TIME, "{ }".getBytes(StandardCharsets.UTF_8), signature, now));
        assertFalse(PaymentWebhookSignature.verify(key, EVENT + "0", TIME, body, signature, now));
        assertFalse(PaymentWebhookSignature.verify(key, EVENT, TIME + 1, body, signature, now));
        assertFalse(PaymentWebhookSignature.verify(key, EVENT, TIME, body, signature, now.plusSeconds(301)));
        assertFalse(PaymentWebhookSignature.verify(key, EVENT, TIME, body, signature, now.minusSeconds(301)));
        assertFalse(PaymentWebhookSignature.verify(key, EVENT, Long.MAX_VALUE, body, signature, now));
    }

    @Test
    void onlyDistinctValidSigningKeysCanOverlapForRotation() {
        String replacement = Base64.getEncoder().encodeToString(new byte[32]);
        var configuration = new PaymentWebhookConfiguration(true, ENDPOINT, "8.8.8.8", "next", replacement,
                "previous", testKeyMaterial());
        assertEquals(2, configuration.receiver().orElseThrow().keys().size());
        assertThrows(IllegalArgumentException.class, () -> new PaymentWebhookConfiguration(true, ENDPOINT, "8.8.8.8",
                "same", replacement, "same", testKeyMaterial()));
        assertThrows(IllegalArgumentException.class, () -> new PaymentWebhookConfiguration(true, ENDPOINT, "8.8.8.8",
                "next", "short", "", ""));
    }

    @Test
    void deliveryClassifierUsesBoundedBackoffAndDoesNotFollowRedirects() {
        var now = Instant.ofEpochSecond(TIME);
        assertEquals("DELIVERED", PaymentWebhookWorker.classify(204, 1, now).status());
        assertEquals("DEAD", PaymentWebhookWorker.classify(302, 1, now).status());
        assertEquals("DEAD", PaymentWebhookWorker.classify(401, 1, now).status());
        assertEquals("DEAD", PaymentWebhookWorker.classify(503, PaymentWebhookWorker.MAX_ATTEMPTS, now).status());
        for (Integer code : java.util.Arrays.asList(null, 408, 425, 429, 503)) {
            var first = PaymentWebhookWorker.classify(code, 1, now);
            var later = PaymentWebhookWorker.classify(code, 5, now);
            assertEquals("PENDING", first.status());
            assertFalse(first.nextAttempt().isBefore(now.plusSeconds(30)));
            assertFalse(later.nextAttempt().isAfter(now.plusSeconds(600)));
            assertTrue(later.nextAttempt().isAfter(first.nextAttempt()));
        }
    }

    private static PaymentWebhookConfiguration.Receiver configure(String endpoint, String address) {
        return new PaymentWebhookConfiguration(true, endpoint, address, "key_2026", testKeyMaterial(), "", "")
                .receiver().orElseThrow();
    }

    private static String testKeyMaterial() {
        byte[] bytes = new byte[32];
        for (int index = 0; index < bytes.length; index++) {
            bytes[index] = (byte) index;
        }
        return Base64.getEncoder().encodeToString(bytes);
    }
}
