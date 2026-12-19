package com.koupreng.backend.notification.application;

import com.koupreng.backend.notification.application.port.WebPushGateway;
import com.koupreng.backend.notification.infrastructure.persistence.WebPushRepository;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.user.application.CurrentUserService;
import com.koupreng.backend.user.domain.AppUser;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class WebPushService {
    public record State(boolean available, String publicKey, Integer categories) { }

    private final WebPushRepository devices;
    private final WebPushGateway gateway;
    private final CurrentUserService accounts;
    private final TransactionTemplate transactions;

    public WebPushService(WebPushRepository devices, WebPushGateway gateway, CurrentUserService accounts,
                          TransactionTemplate transactions) {
        this.devices = devices;
        this.gateway = gateway;
        this.accounts = accounts;
        this.transactions = transactions;
    }

    public State state(Authentication authentication, String audience, UUID id) {
        AppUser account = requireAccount(authentication, audience);
        Integer categories = id == null || !gateway.configured() ? null
                : devices.preferences(account.getId(), audience, id.toString()).orElse(null);
        return new State(gateway.configured(), gateway.publicKey(), categories);
    }

    public void enroll(Authentication authentication, String audience, UUID id, String endpoint,
                       String p256dh, String auth, int categories, String language) {
        requireConfigured();
        AppUser account = requireAccount(authentication, audience);
        requireCategories(audience, categories);
        byte[] encrypted = gateway.protect(id.toString(), endpoint, p256dh, auth);
        String hash = digest(endpoint);
        transactions.executeWithoutResult(status -> {
            devices.lockAccount(account.getId());
            if (!devices.enroll(id.toString(), hash, account.getId(), account.getTokenVersion(), audience,
                    encrypted, categories, language)) {
                throw new ApiException(HttpStatus.CONFLICT, "Reconnect this browser or remove an unused device");
            }
        });
    }

    public void preferences(Authentication authentication, String audience, UUID id, int categories, String language) {
        AppUser account = requireAccount(authentication, audience);
        requireCategories(audience, categories);
        requireDevice(account.getId(), audience, id);
        devices.changePreferences(id.toString(), categories, language);
    }

    public void revoke(Authentication authentication, String audience, UUID id) {
        devices.revoke(id.toString(), requireAccount(authentication, audience).getId(), audience);
    }

    public String test(Authentication authentication, String audience, UUID id) {
        requireConfigured();
        AppUser account = requireAccount(authentication, audience);
        WebPushRepository.Device device = transactions.execute(status -> {
            devices.lockAccount(account.getId());
            var enrolled = requireDevice(account.getId(), audience, id);
            if (!devices.reserveTest(id.toString(), account.getId())) {
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Wait a minute before sending another test");
            }
            return enrolled;
        });
        var outcome = gateway.send(device.id(), device.encrypted(), audience, device.language(), "test", true);
        if (outcome == WebPushGateway.Outcome.EXPIRED) devices.revokeExpired(device);
        return outcome.name();
    }

    private WebPushRepository.Device requireDevice(long userId, String audience, UUID id) {
        return devices.device(userId, audience, id.toString())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Push device is no longer enrolled"));
    }

    private AppUser requireAccount(Authentication authentication, String audience) {
        AppUser account = accounts.currentUser(authentication);
        if (!account.isActive() || account.isDeleted()
                || ("admin".equals(audience) && !"ADMIN".equals(account.getRole().name()))) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Push enrollment is unavailable for this account");
        }
        return account;
    }

    private void requireConfigured() {
        if (!gateway.configured()) throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Web Push is unavailable");
    }

    private static void requireCategories(String audience, int categories) {
        if ("admin".equals(audience) && categories > 7) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid Admin notification categories");
        }
    }

    private static String digest(String endpoint) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(endpoint.getBytes(StandardCharsets.US_ASCII)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
