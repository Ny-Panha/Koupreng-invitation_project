package com.koupreng.backend.auth.application;

import java.util.List;
import java.util.Locale;

import com.koupreng.backend.auth.infrastructure.session.UserAuthCacheService;
import com.koupreng.backend.user.domain.AppUser;
import com.koupreng.backend.user.domain.Role;
import com.koupreng.backend.user.infrastructure.persistence.AppUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Opt-in startup bootstrapper that ensures a configured email has ADMIN access
 * and optionally demotes other ADMIN accounts to USER without deleting regular users.
 */
@Component
public class DefaultAdminBootstrapRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DefaultAdminBootstrapRunner.class);

    private final AppUserRepository userRepository;
    private final UserAuthCacheService userAuthCacheService;
    private final String bootstrapAdminEmail;
    private final boolean demoteOtherAdmins;

    public DefaultAdminBootstrapRunner(
            AppUserRepository userRepository,
            UserAuthCacheService userAuthCacheService,
            @Value("${app.auth.bootstrap-admin-email:${BOOTSTRAP_ADMIN_EMAIL:}}") String bootstrapAdminEmail,
            @Value("${app.auth.bootstrap-admin-demote-others:${BOOTSTRAP_ADMIN_DEMOTE_OTHERS:false}}") boolean demoteOtherAdmins
    ) {
        this.userRepository = userRepository;
        this.userAuthCacheService = userAuthCacheService;
        this.bootstrapAdminEmail = bootstrapAdminEmail == null ? "" : bootstrapAdminEmail.trim();
        this.demoteOtherAdmins = demoteOtherAdmins;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (bootstrapAdminEmail.isBlank()) {
            return;
        }
        String normalizedEmail = bootstrapAdminEmail.toLowerCase(Locale.ROOT);
        AppUser target = userRepository.findByEmailIgnoreCase(normalizedEmail).orElse(null);
        if (target == null) {
            log.warn("Bootstrap admin email '{}' was not found in users table; skipping admin promotion", normalizedEmail);
            return;
        }

        boolean targetChanged = false;
        if (target.getRole() != Role.ADMIN) {
            target.setRole(Role.ADMIN);
            targetChanged = true;
        }
        if (target.isDeleted()) {
            target.setDeleted(false);
            targetChanged = true;
        }
        if (!"ACTIVE".equalsIgnoreCase(target.getStatus())) {
            target.setStatus("ACTIVE");
            targetChanged = true;
        }
        if (targetChanged) {
            target.incrementTokenVersion();
            userRepository.save(target);
            userAuthCacheService.evict(target.getId());
            log.info("Promoted user {} ({}) to ADMIN", target.getId(), normalizedEmail);
        }

        if (!demoteOtherAdmins) {
            return;
        }

        List<AppUser> admins = userRepository.findByRole(Role.ADMIN);
        int demoted = 0;
        for (AppUser admin : admins) {
            if (admin.getId() != null && admin.getId().equals(target.getId())) {
                continue;
            }
            admin.setRole(Role.USER);
            admin.incrementTokenVersion();
            userRepository.save(admin);
            userAuthCacheService.evict(admin.getId());
            demoted++;
        }
        if (demoted > 0) {
            log.info("Demoted {} other ADMIN account(s) to USER while preserving all regular user accounts", demoted);
        }
    }
}
