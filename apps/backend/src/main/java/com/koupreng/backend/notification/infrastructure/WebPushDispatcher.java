package com.koupreng.backend.notification.infrastructure;

import com.koupreng.backend.notification.application.port.WebPushGateway;
import com.koupreng.backend.notification.infrastructure.persistence.WebPushRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.concurrent.ThreadLocalRandom;

@Component
public class WebPushDispatcher {
    private final WebPushRepository repository;
    private final WebPushGateway gateway;

    public WebPushDispatcher(WebPushRepository repository, WebPushGateway gateway) {
        this.repository = repository;
        this.gateway = gateway;
    }

    @Scheduled(fixedDelay = 20000, initialDelay = 20000)
    public void dispatch() {
        if (!gateway.configured()) return;
        repository.enqueueRecentNotifications();
        for (var delivery : repository.due()) {
            if (!repository.claim(delivery)) continue;
            var device = repository.eligibleDevice(delivery).orElse(null);
            int retrySeconds = 0;
            if (device != null && delivery.attempts() < 3) {
                var outcome = gateway.send(device.id(), device.encrypted(), device.audience(), device.language(),
                        Long.toString(delivery.notificationId()), false);
                if (outcome == WebPushGateway.Outcome.EXPIRED) repository.revokeExpired(device);
                if (outcome == WebPushGateway.Outcome.RETRYABLE && delivery.attempts() < 2) {
                    retrySeconds = 30 * (1 << delivery.attempts()) + ThreadLocalRandom.current().nextInt(15);
                }
            }
            repository.complete(delivery, retrySeconds);
        }
    }

    @Scheduled(fixedDelay = 3600000, initialDelay = 3600000)
    public void purge() {
        if (gateway.configured()) repository.purge();
    }
}
