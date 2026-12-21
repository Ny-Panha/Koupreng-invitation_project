package com.koupreng.backend.notification.infrastructure;

import com.koupreng.backend.notification.application.port.WebPushGateway;
import com.koupreng.backend.shared.exception.ApiException;
import nl.martijndwars.webpush.AbstractPushService;
import nl.martijndwars.webpush.Encoding;
import nl.martijndwars.webpush.Notification;
import nl.martijndwars.webpush.Utils;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.security.Security;
import java.time.Duration;
import java.util.Base64;
import java.util.regex.Pattern;

@Component
public class VapidWebPushGateway implements WebPushGateway {
    private static final int IV_BYTES = 12;
    private static final Pattern PROVIDER_PATH = Pattern.compile("/[A-Za-z0-9_~:/+.%=-]{1,2000}");
    private final SecureRandom random = new SecureRandom();
    private final String vapidKey;
    private final SecretKeySpec storageKey;
    private final WebPushEncoder encoder;
    private final HttpClient client;

    public VapidWebPushGateway(@Value("${koupreng.push.public-key:}") String publicKey,
                                @Value("${koupreng.push.private-key:}") String privateKey,
                                @Value("${koupreng.push.storage-key:}") String encryptionKey,
                                @Value("${koupreng.push.subject:}") String subject) {
        if (publicKey.isBlank() && privateKey.isBlank() && encryptionKey.isBlank() && subject.isBlank()) {
            vapidKey = null;
            storageKey = null;
            encoder = null;
            client = null;
            return;
        }
        try {
            byte[] key = Base64.getUrlDecoder().decode(encryptionKey);
            var subjectUri = URI.create(subject);
            if (key.length != 32 || !("mailto".equals(subjectUri.getScheme())
                    || ("https".equals(subjectUri.getScheme()) && subjectUri.getHost() != null))) {
                throw new IllegalArgumentException();
            }
            Security.addProvider(new BouncyCastleProvider());
            encoder = new WebPushEncoder(publicKey, privateKey, subject);
            if (!Utils.verifyKeyPair(encoder.getPrivateKey(), encoder.getPublicKey())) {
                throw new IllegalArgumentException();
            }
            vapidKey = publicKey;
            storageKey = new SecretKeySpec(key, "AES");
            client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4))
                    .followRedirects(HttpClient.Redirect.NEVER).build();
        } catch (GeneralSecurityException | RuntimeException ex) {
            throw new IllegalStateException("Web Push configuration is invalid");
        }
    }

    @Override
    public boolean configured() {
        return encoder != null;
    }

    @Override
    public String publicKey() {
        return vapidKey;
    }

    static URI providerEndpoint(String endpoint) {
        var uri = URI.create(endpoint);
        String path = uri.getRawPath();
        if (!"https".equals(uri.getScheme()) || uri.getRawAuthority() == null
                || !uri.getRawAuthority().equals(uri.getHost()) || uri.getRawQuery() != null
                || uri.getRawFragment() != null || path == null || !PROVIDER_PATH.matcher(path).matches()
                || path.contains("%") || !uri.normalize().equals(uri)) {
            throw new IllegalArgumentException("Unsupported push provider");
        }
        boolean permitted = switch (uri.getHost()) {
            case "fcm.googleapis.com" -> path.matches("/(?:fcm/send|wp)/[A-Za-z0-9_~:+.=-]+");
            case "updates.push.services.mozilla.com" -> path.matches("/wpush/v[12]/[A-Za-z0-9_~:+.=-]+");
            case "web.push.apple.com" -> path.matches("/[A-Za-z0-9_~:+.=-]+");
            default -> false;
        };
        if (!permitted) throw new IllegalArgumentException("Unsupported push provider");
        return uri;
    }

    @Override
    public byte[] protect(String id, String endpoint, String p256dh, String auth) {
        try {
            providerEndpoint(endpoint);
            byte[] point = Base64.getUrlDecoder().decode(p256dh);
            if (point.length != 65 || point[0] != 4 || Base64.getUrlDecoder().decode(auth).length != 16) {
                throw new IllegalArgumentException("Invalid subscription keys");
            }
            Utils.loadPublicKey(point);
        } catch (GeneralSecurityException | IllegalArgumentException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid or unsupported push subscription");
        }
        try {
            byte[] iv = new byte[IV_BYTES];
            random.nextBytes(iv);
            byte[] input = (endpoint + "\n" + p256dh + "\n" + auth).getBytes(StandardCharsets.UTF_8);
            byte[] encrypted = cipher(Cipher.ENCRYPT_MODE, id, iv).doFinal(input);
            return ByteBuffer.allocate(iv.length + encrypted.length).put(iv).put(encrypted).array();
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Could not protect push subscription");
        }
    }

    private Cipher cipher(int mode, String id, byte[] iv) throws GeneralSecurityException {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(mode, storageKey, new GCMParameterSpec(128, iv));
        cipher.updateAAD(id.getBytes(StandardCharsets.US_ASCII));
        return cipher;
    }

    @Override
    public Outcome send(String id, byte[] subscription, String audience, String language, String tag, boolean test) {
        try {
            ByteBuffer input = ByteBuffer.wrap(subscription);
            byte[] iv = new byte[IV_BYTES];
            input.get(iv);
            byte[] encrypted = new byte[input.remaining()];
            input.get(encrypted);
            String[] fields = new String(cipher(Cipher.DECRYPT_MODE, id, iv).doFinal(encrypted),
                    StandardCharsets.UTF_8).split("\n", -1);
            URI endpoint = providerEndpoint(fields[0]);
            String body = """
                    {"v":1,"device":"%s","audience":"%s","language":"%s","tag":"%s","test":%s}
                    """.formatted(id, audience, language, tag, test);
            var request = encoder.encode(new Notification(endpoint.toString(), fields[1], fields[2],
                    body.getBytes(StandardCharsets.UTF_8), test ? 60 : 300));
            var push = HttpRequest.newBuilder(providerEndpoint(request.getUrl()))
                    .timeout(Duration.ofSeconds(8)).POST(HttpRequest.BodyPublishers.ofByteArray(request.getBody()));
            request.getHeaders().forEach(push::header);
            int status = client.send(push.build(), HttpResponse.BodyHandlers.discarding()).statusCode();
            if (status >= 200 && status < 300) return Outcome.ACCEPTED;
            if (status == 404 || status == 410) return Outcome.EXPIRED;
            return status == 429 || status >= 500 ? Outcome.RETRYABLE : Outcome.REJECTED;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return Outcome.RETRYABLE;
        } catch (IOException ex) {
            return Outcome.RETRYABLE;
        } catch (GeneralSecurityException | org.jose4j.lang.JoseException | RuntimeException ex) {
            // Never log provider URLs, headers or key material from exception messages.
            return Outcome.REJECTED;
        }
    }

    private static final class WebPushEncoder extends AbstractPushService<WebPushEncoder> {
        private WebPushEncoder(String publicKey, String privateKey, String subject) throws GeneralSecurityException {
            super(publicKey, privateKey, subject);
        }

        private nl.martijndwars.webpush.HttpRequest encode(Notification notification)
                throws GeneralSecurityException, IOException, org.jose4j.lang.JoseException {
            return prepareRequest(notification, Encoding.AES128GCM);
        }
    }
}
