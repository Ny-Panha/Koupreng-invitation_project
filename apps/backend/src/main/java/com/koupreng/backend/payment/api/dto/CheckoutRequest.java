package com.koupreng.backend.payment.api.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CheckoutRequest(@NotNull Purpose purpose, @Positive long productId,
        @Size(max = 120) String payerName, @Pattern(regexp = "[0-9]{3}") String payerAccountLast3) {
    public enum Purpose { SUBSCRIPTION, TEMPLATE }
}
