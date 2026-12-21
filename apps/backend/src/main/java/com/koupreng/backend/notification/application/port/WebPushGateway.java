package com.koupreng.backend.notification.application.port;

public interface WebPushGateway {
    enum Outcome { ACCEPTED, EXPIRED, RETRYABLE, REJECTED }

    boolean configured();

    String publicKey();

    byte[] protect(String id, String endpoint, String p256dh, String auth);

    Outcome send(String id, byte[] subscription, String audience, String language, String tag, boolean test);
}
