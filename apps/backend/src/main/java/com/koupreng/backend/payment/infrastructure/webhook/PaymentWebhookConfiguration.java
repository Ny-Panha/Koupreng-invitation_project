package com.koupreng.backend.payment.infrastructure.webhook;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.spec.SecretKeySpec;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

@Component
public class PaymentWebhookConfiguration {
    private static final Pattern HOSTNAME = Pattern.compile(
            "(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z][a-z0-9-]{0,62}");
    private static final Pattern KEY_ID = Pattern.compile("[A-Za-z0-9_-]{1,32}");
    private static final Pattern IPV4_LITERAL = Pattern.compile("(?:0|[1-9][0-9]{0,2})(?:\\.(?:0|[1-9][0-9]{0,2})){3}");
    private final Optional<Receiver> receiver;

    public PaymentWebhookConfiguration(
            @Value("${KOUPRENG_PAY_WEBHOOK_ENABLED:false}") boolean enabled,
            @Value("${KOUPRENG_PAY_WEBHOOK_ENDPOINT:}") String endpoint,
            @Value("${KOUPRENG_PAY_WEBHOOK_ALLOWED_IPV4:}") String ip,
            @Value("${KOUPRENG_PAY_WEBHOOK_SIGNING_KEY_ID:}") String signingKeyId,
            @Value("${KOUPRENG_PAY_WEBHOOK_SIGNING_SECRET:}") String signingSecret,
            @Value("${KOUPRENG_PAY_WEBHOOK_PREVIOUS_KEY_ID:}") String previousKeyId,
            @Value("${KOUPRENG_PAY_WEBHOOK_PREVIOUS_SECRET:}") String previousSecret
    ) {
        if (!enabled) {
            receiver = Optional.empty();
            return;
        }
        URI destination = validateEndpoint(endpoint);
        var activeKey = signingKey(signingKeyId, signingSecret);
        List<SigningKey> keys = List.of(activeKey);
        if (!previousKeyId.isBlank() || !previousSecret.isBlank()) {
            var previousKey = signingKey(previousKeyId, previousSecret);
            if (activeKey.id().equals(previousKey.id()) || activeKey.secret().equals(previousKey.secret())) {
                throw new IllegalArgumentException("The previous webhook signing key must differ from the active key");
            }
            keys = List.of(activeKey, previousKey);
        }
        receiver = Optional.of(new Receiver(destination, validateIpv4(ip), digest(destination.toASCIIString()), keys));
    }

    public Optional<Receiver> receiver() {
        return receiver;
    }

    private static URI validateEndpoint(String value) {
        try {
            URI endpoint = new URI(value);
            String host = endpoint.getHost();
            String path = endpoint.getRawPath();
            if ("https".equals(endpoint.getScheme()) && host != null && host.length() <= 253
                    && HOSTNAME.matcher(host).matches() && endpoint.getPort() == -1
                    && endpoint.getRawUserInfo() == null && endpoint.getRawQuery() == null
                    && endpoint.getRawFragment() == null && path.matches("/[A-Za-z0-9_./-]{0,255}")
                    && endpoint.equals(endpoint.normalize())) {
                return endpoint;
            }
        } catch (java.net.URISyntaxException ignored) {
            // Keep the submitted configuration out of the exception and startup logs.
        }
        throw new IllegalArgumentException("KOUPRENG_PAY_WEBHOOK_ENDPOINT must be an HTTPS DNS hostname and explicit path");
    }

    private static Inet4Address validateIpv4(String value) {
        if (IPV4_LITERAL.matcher(value).matches()) {
            try {
                InetAddress address = InetAddress.ofLiteral(value);
                if (address instanceof Inet4Address ipv4 && isPublic(ipv4.getAddress())) {
                    return ipv4;
                }
            } catch (IllegalArgumentException ignored) {
                // Reject malformed addresses without exposing environment configuration.
            }
        }
        throw new IllegalArgumentException("KOUPRENG_PAY_WEBHOOK_ALLOWED_IPV4 must be a public IPv4 address");
    }

    private static boolean isPublic(byte[] ip) {
        int a = Byte.toUnsignedInt(ip[0]);
        int b = Byte.toUnsignedInt(ip[1]);
        int c = Byte.toUnsignedInt(ip[2]);
        // Reject non-public IANA special-purpose blocks and the Azure platform virtual IP.
        return !(a == 0 || a == 10 || a == 127 || a >= 224
                || a == 100 && b >= 64 && b <= 127
                || a == 169 && b == 254
                || a == 172 && b >= 16 && b <= 31
                || a == 192 && (b == 168 || b == 0 && (c == 0 || c == 2) || b == 88 && c == 99)
                || a == 198 && (b == 18 || b == 19 || b == 51 && c == 100)
                || a == 203 && b == 0 && c == 113
                || a == 168 && b == 63 && c == 129 && Byte.toUnsignedInt(ip[3]) == 16);
    }

    private static SigningKey signingKey(String id, String value) {
        try {
            byte[] bytes = Base64.getDecoder().decode(value);
            if (KEY_ID.matcher(id).matches() && bytes.length >= 32 && bytes.length <= 64) {
                return new SigningKey(id, new SecretKeySpec(bytes, "HmacSHA256"));
            }
        } catch (IllegalArgumentException ignored) {
            // Do not include the supplied key material in an error.
        }
        throw new IllegalArgumentException("Webhook signing requires a valid key ID and 32–64 Base64-encoded bytes");
    }

    private static String digest(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.US_ASCII)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is unavailable", ex);
        }
    }

    public record Receiver(URI endpoint, Inet4Address address, String key, List<SigningKey> keys) {
        InetAddress resolve(String host) throws UnknownHostException {
            if (!endpoint.getHost().equalsIgnoreCase(host)) {
                throw new UnknownHostException("Webhook destination is outside the configured allowlist");
            }
            return address;
        }
    }

    public record SigningKey(String id, SecretKeySpec secret) { }
}
