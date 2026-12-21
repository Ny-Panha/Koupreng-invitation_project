package com.koupreng.backend.payment.api.dto;

public record PaymentProviderCapability(String provider, boolean enabled, String mode, boolean checkoutUrlConfigured,
        String merchantName, String currency, boolean dynamicQr, boolean statusVerification,
        boolean automaticSettlement, boolean requiresPayerDetails) { }
