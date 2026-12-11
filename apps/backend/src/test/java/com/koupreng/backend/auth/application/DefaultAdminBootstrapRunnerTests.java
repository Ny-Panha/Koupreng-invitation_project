package com.koupreng.backend.auth.application;

import java.util.List;
import java.util.Optional;

import com.koupreng.backend.auth.infrastructure.session.UserAuthCacheService;
import com.koupreng.backend.user.domain.AppUser;
import com.koupreng.backend.user.domain.Role;
import com.koupreng.backend.user.infrastructure.persistence.AppUserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class DefaultAdminBootstrapRunnerTests {

    @Test
    void promotesTargetAndDemotesOtherAdminsOnly() {
        AppUserRepository userRepository = mock(AppUserRepository.class);
        UserAuthCacheService cacheService = mock(UserAuthCacheService.class);

        AppUser target = new AppUser();
        ReflectionTestUtils.setField(target, "id", 10L);
        target.setEmail("ny_panha@bb.bbu.edu.kh");
        target.setRole(Role.USER);
        target.setStatus("ACTIVE");

        AppUser oldAdmin = new AppUser();
        ReflectionTestUtils.setField(oldAdmin, "id", 1L);
        oldAdmin.setEmail("old-admin@koupreng.com");
        oldAdmin.setRole(Role.ADMIN);
        oldAdmin.setStatus("ACTIVE");

        when(userRepository.findByEmailIgnoreCase("ny_panha@bb.bbu.edu.kh")).thenReturn(Optional.of(target));
        when(userRepository.findByRole(Role.ADMIN)).thenReturn(List.of(oldAdmin, target));

        DefaultAdminBootstrapRunner runner = new DefaultAdminBootstrapRunner(
                userRepository,
                cacheService,
                "ny_panha@bb.bbu.edu.kh",
                true
        );

        runner.run(new DefaultApplicationArguments());

        assertEquals(Role.ADMIN, target.getRole());
        assertEquals(Role.USER, oldAdmin.getRole());
        verify(userRepository).save(target);
        verify(userRepository).save(oldAdmin);
        verify(cacheService).evict(10L);
        verify(cacheService).evict(1L);
    }

    @Test
    void skipsWhenBootstrapEmailIsBlank() {
        AppUserRepository userRepository = mock(AppUserRepository.class);
        UserAuthCacheService cacheService = mock(UserAuthCacheService.class);

        DefaultAdminBootstrapRunner runner = new DefaultAdminBootstrapRunner(
                userRepository,
                cacheService,
                "   ",
                true
        );

        runner.run(new DefaultApplicationArguments());

        verify(userRepository, never()).findByRole(Role.ADMIN);
    }
}
