package com.koupreng.backend.payment.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record PaymentRecoveryRequest(
        @NotBlank @Pattern(regexp = "[0-9]{1,32}") String transactionId,
        @NotBlank @Pattern(regexp = "[0-9]{1,32}") String approvalCode) { }
