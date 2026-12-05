package com.koupreng.backend.user.api.dto;

import java.time.Instant;

import com.koupreng.backend.user.domain.AppUser;
import com.koupreng.backend.user.domain.Role;

public record UserResponse(
        Long id,
        String email,
        String phone,
        String fullName,
        String profileImage,
        Role role,
        String status,
        Instant createdAt,
        Instant updatedAt,
        String accountSource,
        boolean mustChangePassword,
        Instant tempPasswordExpiresAt
) {
    public UserResponse(
            Long id,
            String email,
            String phone,
            String fullName,
            String profileImage,
            Role role,
            String status,
            Instant createdAt,
            Instant updatedAt
    ) {
        this(id, email, phone, fullName, profileImage, role, status, createdAt, updatedAt,
                AppUser.SOURCE_SELF_REGISTERED, false, null);
    }

    public static UserResponse from(AppUser user) {
        return new UserResponse(
                user.getId(),
                user.getEmail(),
                user.getPhone(),
                user.getFullName(),
                user.getProfileImage(),
                user.getRole(),
                user.getStatus(),
                user.getCreatedAt(),
                user.getUpdatedAt(),
                user.getAccountSource() != null ? user.getAccountSource() : AppUser.SOURCE_SELF_REGISTERED,
                user.isMustChangePassword(),
                user.getTempPasswordExpiresAt()
        );
    }
}
