package com.koupreng.backend.shared.config;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.connection.ReactiveRedisConnectionFactory;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = {
        "app.rate-limit.backend=memory",
        "spring.datasource.url=jdbc:h2:mem:redis_health_memory;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.MySQLDialect",
        "app.waf.max-requests-per-minute=1000"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RedisHealthMemoryModeTests {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean(extraInterfaces = ReactiveRedisConnectionFactory.class)
    private RedisConnectionFactory redisConnectionFactory;

    @Test
    @WithMockUser(roles = "ADMIN")
    void reportsDegradedWithoutFailingReadinessOrLeakingSecretsWhenMemoryRateLimitActive() throws Exception {
        when(redisConnectionFactory.getConnection())
                .thenThrow(new RedisConnectionFailureException("Unable to connect to redis://:secret@internal-host:6379"));

        mockMvc.perform(get("/actuator/health/liveness"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        mockMvc.perform(get("/actuator/health/readiness"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DEGRADED"))
                .andExpect(jsonPath("$.components.redis.status").value("DEGRADED"))
                .andExpect(jsonPath("$.components.redis.details.available").value(false))
                .andExpect(jsonPath("$.components.redis.details.required").value(false))
                .andExpect(jsonPath("$.components.redis.details.rateLimitBackend").value("memory"))
                .andExpect(jsonPath("$.components.redis.details.reason").value("RedisConnectionFailureException"))
                .andExpect(content().string(not(containsString("secret"))))
                .andExpect(content().string(not(containsString("internal-host"))));

        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DEGRADED"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void reportsUpAcrossProbesWhenRedisRespondsToPing() throws Exception {
        RedisConnection connection = mock(RedisConnection.class);
        when(connection.ping()).thenReturn("PONG");
        when(redisConnectionFactory.getConnection()).thenReturn(connection);

        mockMvc.perform(get("/actuator/health/readiness"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.components.redis.status").value("UP"))
                .andExpect(jsonPath("$.components.redis.details.available").value(true))
                .andExpect(jsonPath("$.components.redis.details.required").value(false))
                .andExpect(jsonPath("$.components.redis.details.ping").value("PONG"));

        mockMvc.perform(get("/actuator/health/liveness"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }
}
