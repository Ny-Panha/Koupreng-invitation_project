package com.koupreng.backend.shared.config;

import java.nio.charset.StandardCharsets;
import java.util.List;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import jakarta.servlet.Filter;

import com.koupreng.backend.auth.infrastructure.security.AuthRateLimitFilter;
import com.koupreng.backend.auth.infrastructure.security.AppJwtAuthenticationConverter;
import com.koupreng.backend.shared.security.AdminPaymentSecretFilter;
import com.koupreng.backend.shared.security.ApiRequestLoggingFilter;
import com.koupreng.backend.shared.security.ApiSecurityProperties;
import com.koupreng.backend.shared.security.ClientAddressResolver;
import com.koupreng.backend.auth.infrastructure.security.CookieBearerTokenResolver;
import com.koupreng.backend.auth.infrastructure.security.CookieCsrfProtectionMatcher;
import com.koupreng.backend.shared.security.PublicRsvpRateLimitFilter;
import com.koupreng.backend.shared.security.UploadSecurityFilter;
import com.koupreng.backend.shared.security.RateLimitService;
import com.koupreng.backend.shared.security.waf.WafFilter;
import com.koupreng.backend.shared.security.waf.WafProperties;
import com.nimbusds.jose.jwk.source.ImmutableSecret;

import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.ObjectPostProcessor;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.security.web.util.matcher.AnyRequestMatcher;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private static final String[] CSRF_PUBLIC_PATHS = {
            "/api/v1/auth/login", "/api/v1/auth/register",
            "/api/v1/auth/google", "/api/v1/auth/telegram",
            "/api/v1/auth/forgot-password", "/api/v1/auth/reset-password",
            "/api/auth/login", "/api/auth/register",
            "/api/auth/google", "/api/auth/telegram",
            "/api/auth/forgot-password", "/api/auth/reset-password",
            "/api/v1/payway/callback", "/api/v1/payway/return",
            "/api/v1/payway/cancel", "/api/v1/internal/template-payments/**",
            "/api/v1/internal/subscription-payments/**", "/api/v1/public/invitations/**",
            "/api/v1/public/welcome/**", "/api/v1/public/photographer/**",
            "/api/v1/public/packages",
            "/api/v1/telegram/user/webhook",
            "/api/v1/telegram/experience/user/session", "/api/v1/telegram/experience/admin/session",
            "/api/v1/internal/telegram/**",
            "/api/v1/contact", "/api/health", "/actuator/**"
    };

    private static final String API_DOCS_CONTENT_SECURITY_POLICY = "default-src 'self'; "
            + "script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
            + "img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; "
            + "worker-src 'self' blob:; object-src 'none'; "
            + "frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

    @Bean
    @Order(1)
    public SecurityFilterChain openApiSecurityFilterChain(
            HttpSecurity http,
            ApiSecurityProperties apiSecurityProperties
    ) throws Exception {
        http
                .securityMatcher(
                        "/docs",
                        "/docs/**",
                        "/swagger-ui.html",
                        "/swagger-ui/**",
                        "/webjars/swagger-ui/**",
                        "/v3/api-docs",
                        "/v3/api-docs/**",
                        "/v3/api-docs.yaml"
                )
                .cors(cors -> cors.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .headers(headers -> headers
                        .contentSecurityPolicy(csp -> csp.policyDirectives(API_DOCS_CONTENT_SECURITY_POLICY))
                        .frameOptions(frame -> frame.deny())
                        .referrerPolicy(referrer -> referrer.policy(
                                ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER))
                        .httpStrictTransportSecurity(hsts -> {
                            if (apiSecurityProperties.getHttps().isHstsEnabled()) {
                                hsts.includeSubDomains(true)
                                        .maxAgeInSeconds(apiSecurityProperties.getHttps().getHstsMaxAgeSeconds());
                            } else {
                                hsts.disable();
                            }
                        })
                )
                .authorizeHttpRequests(auth -> auth.anyRequest().permitAll())
                .formLogin(form -> form.disable())
                .httpBasic(httpBasic -> httpBasic.disable());

        if (apiSecurityProperties.getHttps().isRequired()) {
            http.redirectToHttps(https -> https.requestMatchers(AnyRequestMatcher.INSTANCE));
        }

        return http.build();
    }

    @Bean
    @Order(2)
    public SecurityFilterChain applicationSecurityFilterChain(
            HttpSecurity http,
            AppJwtAuthenticationConverter jwtAuthenticationConverter,
            WafProperties wafProperties,
            ApiSecurityProperties apiSecurityProperties,
            AppProperties appProperties,
            CorsConfigurationSource corsConfigurationSource,
            BearerTokenResolver bearerTokenResolver,
            com.koupreng.backend.shared.security.ReportAccessAuditFilter reportAccessAuditFilter,
            AdminPaymentSecretFilter adminPaymentSecretFilter,
            RateLimitService rateLimitService,
            ClientAddressResolver clientAddressResolver,
            org.springframework.beans.factory.ObjectProvider<com.koupreng.backend.devmonitor.application.ApiMonitorService> apiMonitorServiceProvider
            ,com.koupreng.backend.telegram.application.TelegramMiniSessions telegramMiniSessions
    ) throws Exception {
        WafFilter wafFilter = new WafFilter(wafProperties, rateLimitService, clientAddressResolver);
        AuthRateLimitFilter authRateLimitFilter = new AuthRateLimitFilter(
                appProperties.getAuth(),
                rateLimitService,
                clientAddressResolver
        );
        PublicRsvpRateLimitFilter publicRsvpRateLimitFilter = new PublicRsvpRateLimitFilter(
                appProperties.getInvitation(),
                rateLimitService,
                clientAddressResolver
        );
        ApiRequestLoggingFilter apiRequestLoggingFilter =
                new ApiRequestLoggingFilter(
                        apiSecurityProperties.getLogging(),
                        apiMonitorServiceProvider.getIfAvailable()
                );

        UploadSecurityFilter uploadSecurityFilter = new UploadSecurityFilter();

        http
                .csrf(csrf -> {
                    if (appProperties.getAuth().getCookie().isEnabled()) {
                        CsrfTokenRequestAttributeHandler handler = new CsrfTokenRequestAttributeHandler();
                        handler.setCsrfRequestAttributeName(null);
                        csrf.csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
                                .csrfTokenRequestHandler(handler)
                                .ignoringRequestMatchers(CSRF_PUBLIC_PATHS)
                                .withObjectPostProcessor(new ObjectPostProcessor<Filter>() {
                                    @Override
                                    public <O extends Filter> O postProcess(O filter) {
                                        // OAuth resource-server defaults exempt every token resolved by our
                                        // cookie-aware resolver. Replace that matcher after configuration.
                                        if (filter instanceof CsrfFilter csrfFilter) {
                                            csrfFilter.setRequireCsrfProtectionMatcher(new CookieCsrfProtectionMatcher(CSRF_PUBLIC_PATHS));
                                        }
                                        return filter;
                                    }
                                });
                    } else {
                        csrf.disable();
                    }
                })
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .headers(headers -> headers
                        .contentSecurityPolicy(csp -> csp.policyDirectives(
                                "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"))
                        .frameOptions(frame -> frame.deny())
                        .referrerPolicy(referrer -> referrer.policy(
                                ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER))
                        .httpStrictTransportSecurity(hsts -> {
                            if (apiSecurityProperties.getHttps().isHstsEnabled()) {
                                hsts.includeSubDomains(true)
                                        .maxAgeInSeconds(apiSecurityProperties.getHttps().getHstsMaxAgeSeconds());
                            } else {
                                hsts.disable();
                            }
                        })
                )
                .addFilterBefore(wafFilter, BearerTokenAuthenticationFilter.class)
                .addFilterBefore(adminPaymentSecretFilter, BearerTokenAuthenticationFilter.class)
                .addFilterAfter(authRateLimitFilter, WafFilter.class)
                .addFilterAfter(publicRsvpRateLimitFilter, AuthRateLimitFilter.class)
                .addFilterBefore(apiRequestLoggingFilter, WafFilter.class)
                .addFilterAfter(uploadSecurityFilter, BearerTokenAuthenticationFilter.class)
                .addFilterAfter(new com.koupreng.backend.telegram.infrastructure.TelegramSessionScopeFilter(telegramMiniSessions), BearerTokenAuthenticationFilter.class)
                .addFilterAfter(reportAccessAuditFilter, BearerTokenAuthenticationFilter.class)
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/api/**").permitAll()
                        .requestMatchers("/", "/api/health").permitAll()
                        .requestMatchers("/uploads/**").permitAll()
                        .requestMatchers("/actuator/health", "/actuator/health/**",
                                "/actuator/info", "/actuator/prometheus").permitAll()
                        .requestMatchers("/actuator/**").hasRole("ADMIN")
                        .requestMatchers("/api/auth/login", "/api/auth/register",
                                "/api/auth/google", "/api/auth/telegram",
                                "/api/auth/forgot-password", "/api/auth/reset-password").permitAll()
                        .requestMatchers("/api/v1/auth/login", "/api/v1/auth/register",
                                "/api/v1/auth/google", "/api/v1/auth/telegram",
                                "/api/v1/auth/forgot-password", "/api/v1/auth/reset-password").permitAll()
                        .requestMatchers("/api/invitations/templates",
                                "/api/invitations/templates/**").permitAll()
                        .requestMatchers("/api/invitations/shared/**").permitAll()
                        .requestMatchers("/api/v1/templates",
                                "/api/v1/templates/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/i18n/messages").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/contact").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/public/packages").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/public/music").permitAll()
                        .requestMatchers("/api/v1/public/invitations/**").permitAll()
                        .requestMatchers("/api/v1/public/welcome/**").permitAll()
                        .requestMatchers("/api/v1/public/photographer/**").permitAll()
                        .requestMatchers("/api/v1/payway/callback",
                                "/api/v1/payway/return",
                                "/api/v1/payway/cancel").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/telegram/user/webhook").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/telegram/experience/user/session", "/api/v1/telegram/experience/admin/session").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/telegram/experience/user/config", "/api/v1/telegram/experience/admin/config").permitAll()
                        .requestMatchers("/api/v1/internal/telegram/**").permitAll()
                        .requestMatchers("/api/v1/internal/template-payments/**").permitAll()
                        .requestMatchers("/api/v1/internal/subscription-payments/**").permitAll()
                        .requestMatchers("/api/v1/dev-monitor/telemetry").permitAll()
                        .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/v1/auth/me", "/api/v1/auth/change-password", "/api/v1/auth/logout",
                                "/api/auth/me", "/api/auth/change-password", "/api/auth/logout").authenticated()
                        .anyRequest().hasAnyRole("USER", "STAFF", "ADMIN")
                )
                .oauth2ResourceServer(oauth2 -> oauth2
                        .bearerTokenResolver(bearerTokenResolver)
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter))
                )
                .formLogin(form -> form.disable())
                .httpBasic(httpBasic -> httpBasic.disable());

        if (apiSecurityProperties.getCors().isEnabled()) {
            http.cors(cors -> cors.configurationSource(corsConfigurationSource));
        } else {
            http.cors(cors -> cors.disable());
        }

        if (apiSecurityProperties.getHttps().isRequired()) {
            http.redirectToHttps(https -> https.requestMatchers(AnyRequestMatcher.INSTANCE));
        }

        return http.build();
    }

    @Bean
    public AppJwtAuthenticationConverter jwtAuthenticationConverter(
            com.koupreng.backend.auth.infrastructure.session.UserAuthCacheService userAuthCacheService,
            com.koupreng.backend.user.infrastructure.persistence.AppUserRepository userRepository
    ) {
        return new AppJwtAuthenticationConverter(userAuthCacheService, userRepository);
    }

    @Bean
    public UserDetailsService userDetailsService(
            com.koupreng.backend.user.infrastructure.persistence.AppUserRepository userRepository
    ) {
        return username -> {
            com.koupreng.backend.user.domain.AppUser user = userRepository.findByEmailIgnoreCase(username)
                    .or(() -> userRepository.findByPhone(username))
                    .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));

            return User.withUsername(user.getEmail() != null ? user.getEmail() : user.getPhone())
                    .password(user.getPasswordHash())
                    .authorities("ROLE_" + user.getRole().name())
                    .accountLocked(!user.isActive())
                    .disabled(!user.isActive())
                    .build();
        };
    }

    @Bean
    public DaoAuthenticationProvider daoAuthenticationProvider(
            UserDetailsService userDetailsService,
            PasswordEncoder passwordEncoder
    ) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder);
        return provider;
    }

    @Bean
    public FilterRegistrationBean<com.koupreng.backend.shared.security.ReportAccessAuditFilter> reportAuditRegistration(
            com.koupreng.backend.shared.security.ReportAccessAuditFilter filter) {
        var registration = new FilterRegistrationBean<>(filter); registration.setEnabled(false); return registration;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public JwtEncoder jwtEncoder(AppProperties appProperties) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(jwtSecretKey(appProperties)));
    }

    @Bean
    public JwtDecoder jwtDecoder(AppProperties appProperties) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder
                .withSecretKey(jwtSecretKey(appProperties))
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
        decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(appProperties.getJwt().getIssuer()));
        return decoder;
    }

    @Bean
    public BearerTokenResolver bearerTokenResolver(AppProperties appProperties) {
        return new CookieBearerTokenResolver(appProperties.getAuth().getCookie());
    }

    @Bean
    public FilterRegistrationBean<AdminPaymentSecretFilter> adminPaymentSecretFilterRegistration(
            AdminPaymentSecretFilter adminPaymentSecretFilter
    ) {
        FilterRegistrationBean<AdminPaymentSecretFilter> registration =
                new FilterRegistrationBean<>(adminPaymentSecretFilter);
        registration.setEnabled(false);
        return registration;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(ApiSecurityProperties apiSecurityProperties) {
        ApiSecurityProperties.Cors corsProperties = apiSecurityProperties.getCors();

        if (corsProperties.isAllowCredentials() && corsProperties.getAllowedOrigins().contains("*")) {
            throw new IllegalStateException(
                    "CORS_ALLOW_CREDENTIALS cannot be true when CORS_ALLOWED_ORIGINS contains *"
            );
        }

        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(List.copyOf(corsProperties.getAllowedOrigins()));
        configuration.setAllowedMethods(List.copyOf(corsProperties.getAllowedMethods()));
        configuration.setAllowedHeaders(List.copyOf(corsProperties.getAllowedHeaders()));
        configuration.setExposedHeaders(List.copyOf(corsProperties.getExposedHeaders()));
        configuration.addExposedHeader("X-XSRF-TOKEN");
        configuration.setAllowCredentials(corsProperties.isAllowCredentials());
        configuration.setMaxAge(corsProperties.getMaxAgeSeconds());

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/v1/internal/**", new CorsConfiguration());
        source.registerCorsConfiguration("/api/**", configuration);
        // Canvas ticket export reads public images anonymously from the configured UI origins.
        CorsConfiguration assets = new CorsConfiguration();
        assets.setAllowedOriginPatterns(List.copyOf(corsProperties.getAllowedOrigins()));
        assets.setAllowedMethods(List.of("GET", "HEAD"));
        assets.setAllowedHeaders(List.of("Range"));
        assets.setExposedHeaders(List.of("Content-Length", "Content-Range", "Accept-Ranges"));
        assets.setAllowCredentials(false);
        assets.setMaxAge(corsProperties.getMaxAgeSeconds());
        source.registerCorsConfiguration("/uploads/**", assets);
        return source;
    }

    private SecretKey jwtSecretKey(AppProperties appProperties) {
        byte[] secret = appProperties.getJwt().getSecret().getBytes(StandardCharsets.UTF_8);
        return new SecretKeySpec(secret, "HmacSHA256");
    }
}
