package com.koupreng.backend.payment.api.dto;

import java.time.Instant;

public record CheckoutResponse(String paymentId, String orderCode, String provider, String purpose,
        String productName, String amount, String currency, String status, String merchantName, String paymentNote,
        Checkout checkout) {
    public record Checkout(String checkoutUrl, Instant expiresAt, String qrString, String qrImageUrl, String deepLink) { }
}
