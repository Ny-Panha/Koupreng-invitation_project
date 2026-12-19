package com.koupreng.backend.payment.infrastructure.webhook;

import com.koupreng.backend.payment.infrastructure.webhook.PaymentWebhookConfiguration.Receiver;
import jakarta.annotation.PreDestroy;
import org.apache.hc.client5.http.DnsResolver;
import org.apache.hc.client5.http.classic.methods.HttpPost;
import org.apache.hc.client5.http.config.ConnectionConfig;
import org.apache.hc.client5.http.config.RequestConfig;
import org.apache.hc.client5.http.config.TlsConfig;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.apache.hc.client5.http.impl.io.ManagedHttpClientConnectionFactory;
import org.apache.hc.client5.http.impl.io.PoolingHttpClientConnectionManagerBuilder;
import org.apache.hc.client5.http.ssl.ClientTlsStrategyBuilder;
import org.apache.hc.client5.http.ssl.HostnameVerificationPolicy;
import org.apache.hc.core5.http.ContentType;
import org.apache.hc.core5.http.config.Http1Config;
import org.apache.hc.core5.http.io.entity.ByteArrayEntity;
import org.apache.hc.core5.http.ssl.TLS;
import org.apache.hc.core5.io.CloseMode;
import org.apache.hc.core5.util.Timeout;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import javax.net.ssl.SSLContext;
import java.io.IOException;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.time.Instant;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Component
public class PaymentWebhookTransport implements AutoCloseable {
    private final Receiver receiver;
    private final CloseableHttpClient client;
    private final ScheduledExecutorService deadlines;

    @Autowired
    public PaymentWebhookTransport(PaymentWebhookConfiguration configuration) {
        this(configuration.receiver().orElse(null), null);
    }

    PaymentWebhookTransport(Receiver receiver, SSLContext sslContext) {
        this.receiver = receiver;
        this.client = receiver == null ? null : clientFor(receiver, sslContext);
        this.deadlines = receiver == null ? null : Executors.newSingleThreadScheduledExecutor(
                Thread.ofVirtual().name("pay-webhook-deadline").factory());
    }

    public int send(String eventId, byte[] body, Instant now) throws IOException {
        if (receiver == null) {
            throw new IllegalStateException("Payment webhook delivery is disabled");
        }
        long timestamp = now.getEpochSecond();
        var request = new HttpPost(receiver.endpoint());
        request.setHeader("KoupReng-Webhook-Id", eventId);
        request.setHeader("KoupReng-Webhook-Timestamp", Long.toString(timestamp));
        request.setHeader("KoupReng-Webhook-Signature", receiver.keys().stream()
                .map(key -> key.id() + "=" + PaymentWebhookSignature.sign(key, eventId, timestamp, body))
                .collect(Collectors.joining(",")));
        request.setEntity(new ByteArrayEntity(body, ContentType.APPLICATION_JSON));

        var deadline = deadlines.schedule(request::cancel, 10, TimeUnit.SECONDS);
        try (var response = client.executeOpen(null, request, null)) {
            // Acknowledge by status alone. Abort the connection before close can drain a response body.
            int code = response.getCode();
            request.cancel();
            return code;
        } finally {
            deadline.cancel(false);
        }
    }

    @PreDestroy
    @Override
    public void close() {
        if (client != null) {
            client.close(CloseMode.IMMEDIATE);
            deadlines.shutdownNow();
        }
    }

    private static CloseableHttpClient clientFor(Receiver receiver, SSLContext sslContext) {
        DnsResolver pinned = new DnsResolver() {
            @Override
            public InetAddress[] resolve(String host) throws UnknownHostException {
                return new InetAddress[]{receiver.resolve(host)};
            }

            @Override
            public String resolveCanonicalHostname(String host) throws UnknownHostException {
                receiver.resolve(host);
                return receiver.endpoint().getHost();
            }
        };
        var tls = ClientTlsStrategyBuilder.create()
                .setSslContext(sslContext)
                .setTlsVersions(TLS.V_1_2, TLS.V_1_3)
                .setHostVerificationPolicy(HostnameVerificationPolicy.BOTH)
                .buildClassic();
        var connectionFactory = ManagedHttpClientConnectionFactory.builder()
                .http1Config(Http1Config.custom().setMaxHeaderCount(32).setMaxLineLength(4096)
                        .setMaxEmptyLineCount(4).build())
                .build();
        var connectionManager = PoolingHttpClientConnectionManagerBuilder.create()
                .setDnsResolver(pinned)
                .setTlsSocketStrategy(tls)
                .setConnectionFactory(connectionFactory)
                .setMaxConnTotal(1)
                .setDefaultConnectionConfig(ConnectionConfig.custom()
                        .setConnectTimeout(Timeout.ofSeconds(3)).setSocketTimeout(Timeout.ofSeconds(4)).build())
                .setDefaultTlsConfig(TlsConfig.custom().setHandshakeTimeout(Timeout.ofSeconds(4)).build())
                .build();
        return HttpClients.custom().setConnectionManager(connectionManager)
                .disableRedirectHandling().disableAutomaticRetries().disableCookieManagement()
                .disableAuthCaching().disableContentCompression()
                .setConnectionReuseStrategy((request, response, context) -> false)
                .setDefaultRequestConfig(RequestConfig.custom()
                        .setConnectionRequestTimeout(Timeout.ofSeconds(1)).setResponseTimeout(Timeout.ofSeconds(4))
                        .setAuthenticationEnabled(false).setProtocolUpgradeEnabled(false).build())
                .build();
    }
}
