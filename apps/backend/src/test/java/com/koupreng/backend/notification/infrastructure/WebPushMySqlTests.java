package com.koupreng.backend.notification.infrastructure;

import com.koupreng.backend.notification.application.port.WebPushGateway;
import com.koupreng.backend.notification.infrastructure.persistence.WebPushRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.MockMvcPrint;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc(print = MockMvcPrint.NONE)
@EnabledIfEnvironmentVariable(named = "RUN_FLYWAY_INTEGRATION", matches = "true")
@Transactional
class WebPushMySqlTests {
    private static final String USER = "/api/v1/notifications/push";
    private static final String ADMIN = "/api/v1/admin/notifications/push";
    @Autowired private JdbcClient db;
    @Autowired private MockMvc http;
    @Autowired private WebPushRepository devices;
    @MockitoBean private WebPushGateway gateway;

    @DynamicPropertySource
    static void mysql(DynamicPropertyRegistry settings) {
        settings.add("spring.datasource.url", () -> System.getenv("FLYWAY_TEST_DB_URL"));
        settings.add("spring.datasource.username", () -> System.getenv("FLYWAY_TEST_DB_USERNAME"));
        settings.add("spring.datasource.password", () -> System.getenv("FLYWAY_TEST_DB_PASSWORD"));
        settings.add("spring.datasource.driver-class-name", () -> "com.mysql.cj.jdbc.Driver");
        settings.add("spring.flyway.enabled", () -> true);
        settings.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        settings.add("spring.jpa.properties.hibernate.boot.allow_jdbc_metadata_access", () -> true);
    }

    @Test
    void scopesSubscriptionsTestsAndRevocationsByAccountAndAudience() throws Exception {
        var owner = account("USER");
        var other = account("USER");
        var admin = account("ADMIN");
        var device = UUID.randomUUID();
        var duplicate = UUID.randomUUID();
        when(gateway.configured()).thenReturn(true);
        when(gateway.protect(anyString(), anyString(), anyString(), anyString())).thenReturn(new byte[]{7, 4});
        when(gateway.send(anyString(), any(), anyString(), anyString(), anyString(), anyBoolean()))
                .thenReturn(WebPushGateway.Outcome.ACCEPTED);
        String body = """
                {"endpoint":"https://fcm.googleapis.com/wp/fixture","p256dh":"%s","auth":"%s",
                "preferences":{"categories":3,"language":"en"}}
                """.formatted("A".repeat(87), "A".repeat(22));

        http.perform(get(USER)).andExpect(status().isUnauthorized());
        http.perform(put(USER + "/" + device).with(user(owner)).contentType("application/json").content(body))
                .andExpect(status().isNoContent());
        http.perform(put(USER + "/" + device).with(user(owner)).contentType("application/json").content(body))
                .andExpect(status().isNoContent());
        http.perform(put(USER + "/" + duplicate).with(user(other)).contentType("application/json").content(body))
                .andExpect(status().isConflict());
        http.perform(get(ADMIN).with(user(owner))).andExpect(status().isForbidden());
        http.perform(get(ADMIN).param("device", device.toString()).with(user(admin).roles("ADMIN")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.categories").doesNotExist());
        http.perform(delete(USER + "/" + device).with(user(other))).andExpect(status().isNoContent());
        http.perform(post(USER + "/" + device + "/test").with(user(owner)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.outcome").value("ACCEPTED"));
        http.perform(post(USER + "/" + device + "/test").with(user(owner)))
                .andExpect(status().isTooManyRequests());
        http.perform(delete(USER + "/" + device).with(user(owner))).andExpect(status().isNoContent());
        assertThat(devices.device(Long.parseLong(owner), "user", device.toString())).isEmpty();
    }

    @Test
    void outboxDeduplicatesAndRechecksOptOutAndSessionRevocation() {
        long owner = Long.parseLong(account("USER"));
        String device = UUID.randomUUID().toString();
        assertThat(devices.enroll(device, "a".repeat(64), owner, 0, "user", new byte[]{1}, 1, "km")).isTrue();
        db.sql("""
                INSERT INTO notifications (user_id,type,channel,status,title,created_at,updated_at,delivery_attempts)
                VALUES (:user,'RSVP_RECEIVED','SYSTEM','SENT','Fixture response',CURRENT_TIMESTAMP(6),CURRENT_TIMESTAMP(6),0)
                """).param("user", owner).update();
        devices.enqueueRecentNotifications();
        devices.enqueueRecentNotifications();
        var due = devices.due().stream().filter(row -> row.deviceId().equals(device)).toList();
        assertThat(due).hasSize(1);
        var delivery = due.getFirst();
        assertThat(devices.claim(delivery)).isTrue();
        assertThat(devices.claim(delivery)).isFalse();
        assertThat(devices.eligibleDevice(delivery)).isPresent();
        devices.changePreferences(device, 0, "en");
        assertThat(devices.eligibleDevice(delivery)).isEmpty();
        devices.changePreferences(device, 1, "en");
        db.sql("UPDATE users SET token_version=token_version+1 WHERE user_id=:user").param("user", owner).update();
        assertThat(devices.eligibleDevice(delivery)).isEmpty();
        devices.complete(delivery, 0);
    }

    private String account(String role) {
        String email = "push-" + UUID.randomUUID() + "@example.test";
        db.sql("""
                INSERT INTO users (email, full_name, role, status, created_at, updated_at)
                VALUES (:email,'Push fixture',:role,'ACTIVE',CURRENT_TIMESTAMP(6),CURRENT_TIMESTAMP(6))
                """).param("email", email).param("role", role).update();
        return db.sql("SELECT user_id FROM users WHERE email=:email")
                .param("email", email).query(String.class).single();
    }
}
