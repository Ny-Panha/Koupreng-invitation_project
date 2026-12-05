package com.koupreng.backend.admin.api.dto;

import com.koupreng.backend.user.domain.AppUser;
import com.koupreng.backend.user.domain.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminUserResponse {

    private Long id;
    private String fullName;
    private String email;
    private String phone;
    private Role role;
    private String status;
    private boolean active;
    private String accountSource;
    private boolean mustChangePassword;
    private Instant tempPasswordExpiresAt;
    private Long createdByAdminId;
    private String activePlanCode;
    private String activePlanName;
    private String subscriptionSource;
    private Instant subscriptionExpiresAt;
    private Instant createdAt;
    private Instant updatedAt;

    public static AdminUserResponse from(AppUser user) {
        return AdminUserResponse.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .role(user.getRole())
                .status(user.getStatus())
                .active(user.isActive())
                .accountSource(user.getAccountSource() != null ? user.getAccountSource() : AppUser.SOURCE_LEGACY_UNKNOWN)
                .mustChangePassword(user.isMustChangePassword())
                .tempPasswordExpiresAt(user.getTempPasswordExpiresAt())
                .createdByAdminId(user.getCreatedByAdminId())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }
}
