package com.koupreng.backend.shared.config;

import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.health.contributor.Health;
import org.springframework.boot.health.contributor.HealthContributor;
import org.springframework.boot.health.contributor.HealthIndicator;
import org.springframework.boot.health.contributor.Status;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.connection.RedisConnectionFactory;

@Configuration(proxyBeanMethods = false)
public class RedisHealthConfiguration {

    public static final Status DEGRADED = new Status("DEGRADED");
    private static final long HEALTH_PING_TIMEOUT_MILLIS = 1500L;

    @Bean(name = "redisHealthContributor")
    public HealthContributor redisHealthContributor(
            ObjectProvider<RedisConnectionFactory> connectionFactoryProvider,
            AppProperties appProperties
    ) {
        return new RedisStatusHealthIndicator(connectionFactoryProvider, appProperties);
    }

    static final class RedisStatusHealthIndicator implements HealthIndicator {

        private final ObjectProvider<RedisConnectionFactory> connectionFactoryProvider;
        private final AppProperties appProperties;

        RedisStatusHealthIndicator(
                ObjectProvider<RedisConnectionFactory> connectionFactoryProvider,
                AppProperties appProperties
        ) {
            this.connectionFactoryProvider = connectionFactoryProvider;
            this.appProperties = appProperties;
        }

        @Override
        public Health health() {
            AppProperties.RateLimit rateLimit = appProperties.getRateLimit();
            boolean redisRequired = rateLimit.getBackend() == AppProperties.RateLimit.Backend.REDIS;
            String backendName = redisRequired ? "redis" : "memory";
            RedisConnectionFactory factory = connectionFactoryProvider.getIfAvailable();

            if (factory == null) {
                return unavailableHealth(
                        redisRequired,
                        backendName,
                        rateLimit.isFailClosed(),
                        "RedisConnectionFactoryUnavailable"
                );
            }

            try {
                String response = pingBounded(factory);
                return Health.up()
                        .withDetail("available", true)
                        .withDetail("required", redisRequired)
                        .withDetail("rateLimitBackend", backendName)
                        .withDetail("ping", response == null || response.isBlank() ? "PONG" : response)
                        .build();
            } catch (Exception ex) {
                Throwable cause = (ex instanceof ExecutionException && ex.getCause() != null)
                        ? ex.getCause()
                        : ex;
                return unavailableHealth(
                        redisRequired,
                        backendName,
                        rateLimit.isFailClosed(),
                        cause.getClass().getSimpleName()
                );
            }
        }

        private String pingBounded(RedisConnectionFactory factory) throws Exception {
            CompletableFuture<String> pingFuture = CompletableFuture.supplyAsync(() -> {
                try (RedisConnection connection = factory.getConnection()) {
                    return connection.ping();
                }
            });
            try {
                return pingFuture.get(HEALTH_PING_TIMEOUT_MILLIS, TimeUnit.MILLISECONDS);
            } catch (InterruptedException interrupted) {
                Thread.currentThread().interrupt();
                pingFuture.cancel(true);
                throw interrupted;
            } catch (Exception ex) {
                pingFuture.cancel(true);
                throw ex;
            }
        }

        private Health unavailableHealth(
                boolean redisRequired,
                String backendName,
                boolean failClosed,
                String reason
        ) {
            Health.Builder builder = redisRequired ? Health.down() : Health.status(DEGRADED);
            builder.withDetail("available", false)
                    .withDetail("required", redisRequired)
                    .withDetail("rateLimitBackend", backendName)
                    .withDetail("reason", reason);
            if (redisRequired) {
                builder.withDetail("failClosed", failClosed);
            } else {
                builder.withDetail("fallback", "in-memory-rate-limit-and-db-auth-cache");
            }
            return builder.build();
        }
    }
}
