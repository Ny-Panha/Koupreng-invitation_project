package com.koupreng.backend.payment.infrastructure.webhook;

import com.koupreng.backend.payment.infrastructure.webhook.PaymentWebhookConfiguration.Receiver;
import com.koupreng.backend.payment.infrastructure.webhook.PaymentWebhookConfiguration.SigningKey;
import com.sun.net.httpserver.HttpsConfigurator;
import com.sun.net.httpserver.HttpsServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import javax.crypto.spec.SecretKeySpec;
import javax.net.ssl.KeyManagerFactory;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLException;
import javax.net.ssl.TrustManagerFactory;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

class PaymentWebhookTransportTests {
    private static final String HOST = "hooks.fixture.test";
    private static final SigningKey KEY = new SigningKey("fixture", new SecretKeySpec(new byte[32], "HmacSHA256"));
    private static final AtomicReference<Captured> RECEIVED = new AtomicReference<>();
    private static final AtomicInteger REDIRECT_HITS = new AtomicInteger();
    private static SSLContext clientTls;
    private static HttpsServer server;
    @TempDir static Path artifacts;

    @BeforeAll
    static void startHttpsFixture() throws Exception {
        String password = UUID.randomUUID().toString();
        Path keyFile = artifacts.resolve("fixture.p12");
        Path keytool = Path.of(System.getProperty("java.home"), "bin",
                System.getProperty("os.name").startsWith("Windows") ? "keytool.exe" : "keytool");
        Process generator = new ProcessBuilder(keytool.toString(), "-genkeypair", "-noprompt", "-keyalg", "EC",
                "-alias", "fixture", "-dname", "CN=" + HOST, "-ext", "SAN=dns:" + HOST, "-validity", "2",
                "-storetype", "PKCS12", "-keystore", keyFile.toString(), "-storepass", password)
                .redirectErrorStream(true).start();
        if (!generator.waitFor(20, TimeUnit.SECONDS)) {
            generator.destroyForcibly();
            fail("Could not generate the local HTTPS fixture certificate in time");
        }
        assertEquals(0, generator.exitValue(), "Local HTTPS fixture certificate generation failed");

        KeyStore serverKeys = KeyStore.getInstance("PKCS12");
        try (var input = Files.newInputStream(keyFile)) {
            serverKeys.load(input, password.toCharArray());
        }
        var keyManagers = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
        keyManagers.init(serverKeys, password.toCharArray());
        SSLContext serverTls = SSLContext.getInstance("TLS");
        serverTls.init(keyManagers.getKeyManagers(), null, null);

        KeyStore clientTrust = KeyStore.getInstance("PKCS12");
        clientTrust.load(null, null);
        clientTrust.setCertificateEntry("fixture", serverKeys.getCertificate("fixture"));
        var trustManagers = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
        trustManagers.init(clientTrust);
        clientTls = SSLContext.getInstance("TLS");
        clientTls.init(null, trustManagers.getTrustManagers(), null);

        server = HttpsServer.create(new InetSocketAddress(InetAddress.ofLiteral("127.0.0.1"), 0), 0);
        server.setHttpsConfigurator(new HttpsConfigurator(serverTls));
        server.createContext("/collect", exchange -> {
            try (exchange) {
                var headers = exchange.getRequestHeaders();
                RECEIVED.set(new Captured(headers.getFirst("KoupReng-Webhook-Id"),
                        headers.getFirst("KoupReng-Webhook-Timestamp"), headers.getFirst("KoupReng-Webhook-Signature"),
                        exchange.getRequestBody().readNBytes(1024)));
                exchange.sendResponseHeaders(204, -1);
            }
        });
        server.createContext("/redirect", exchange -> {
            try (exchange) {
                exchange.getResponseHeaders().set("Location", endpoint(HOST, "/target").toString());
                exchange.sendResponseHeaders(302, -1);
            }
        });
        server.createContext("/target", exchange -> {
            try (exchange) {
                REDIRECT_HITS.incrementAndGet();
                exchange.sendResponseHeaders(204, -1);
            }
        });
        server.start();
    }

    @AfterAll
    static void stopHttpsFixture() {
        if (server != null) {
            server.stop(0);
        }
    }

    @Test
    void pinnedHttpsDeliveryUsesTheConfiguredHostnameAndSignsTheExactBody() throws Exception {
        Instant now = Instant.now();
        String eventId = UUID.randomUUID().toString();
        byte[] body = "{\"data\":\"កម្ពុជា\"}".getBytes(StandardCharsets.UTF_8);
        try (var transport = transport(HOST, "/collect")) {
            assertEquals(204, transport.send(eventId, body, now));
        }

        var response = RECEIVED.get();
        assertEquals(eventId, response.eventId());
        assertArrayEquals(body, response.body());
        String[] signature = response.signature().split("=", 2);
        assertEquals(KEY.id(), signature[0]);
        assertTrue(PaymentWebhookSignature.verify(KEY, response.eventId(), Long.parseLong(response.timestamp()),
                response.body(), signature[1], now));
    }

    @Test
    void redirectIsNotFollowedAndWrongHostnameFailsTls() throws Exception {
        try (var transport = transport(HOST, "/redirect")) {
            assertEquals(302, transport.send(UUID.randomUUID().toString(), new byte[0], Instant.now()));
            assertEquals(0, REDIRECT_HITS.get());
        }
        try (var transport = transport("wrong.fixture.test", "/collect")) {
            assertThrows(SSLException.class,
                    () -> transport.send(UUID.randomUUID().toString(), new byte[0], Instant.now()));
        }
    }

    private static PaymentWebhookTransport transport(String host, String path) {
        // Production configuration rejects loopback addresses and alternate ports.
        var receiver = new Receiver(endpoint(host, path), (Inet4Address) InetAddress.ofLiteral("127.0.0.1"), "fixture",
                List.of(KEY));
        return new PaymentWebhookTransport(receiver, clientTls);
    }

    private static URI endpoint(String host, String path) {
        return URI.create("https://" + host + ":" + server.getAddress().getPort() + path);
    }

    private record Captured(String eventId, String timestamp, String signature, byte[] body) { }
}
