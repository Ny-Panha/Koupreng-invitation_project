package com.koupreng.backend.admin.api.dto;

import java.util.List;

public record AdminAccountPage(List<AdminUserResponse> accounts, long total, int totalPages,
        long totalAccounts, long activeAccounts, long staffAccounts) {}
