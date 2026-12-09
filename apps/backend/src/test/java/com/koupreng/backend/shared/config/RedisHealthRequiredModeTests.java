package com.koupreng.backend.shared.config;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
        "app.rate-limit.backend=redis",
        "app.rate-limit.fail-closed=true",
        "spring.datasource.url=jdbc:h2:mem:redis_health_required;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.MySQLDialect",
        "app.waf.max-requests-per-minute=1000"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RedisHealthRequiredModeTests {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean(extraInterfaces = ReactiveRedisConnectionFactory.class)
    private RedisConnectionFactory redisConnectionFactory;

    @Test
    @WithMockUser(roles = "ADMIN")
    void failsReadinessWith503WhileKeepingLivenessUpWhenRequiredRedisIsUnavailable() throws Exception {
        when(redisConnectionFactory.getConnection())
                .thenThrow(new RedisConnectionFailureException("Connection refused"));

        mockMvc.perform(get("/actuator/health/liveness"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        mockMvc.perform(get("/actuator/health/readiness"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value("DOWN"))
                .andExpect(jsonPath("$.components.redis.status").value("DOWN"))
                .andExpect(jsonPath("$.components.redis.details.available").value(false))
                .andExpect(jsonPath("$.components.redis.details.required").value(true))
                .andExpect(jsonPath("$.components.redis.details.rateLimitBackend").value("redis"))
                .andExpect(jsonPath("$.components.redis.details.failClosed").value(true));

        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value("DOWN"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void reportsReadinessUpWhenRequiredRedisIsReachable() throws Exception {
        RedisConnection connection = mock(RedisConnection.class);
        when(connection.ping()).thenReturn("PONG");
        when(redisConnectionFactory.getConnection()).thenReturn(connection);

        mockMvc.perform(get("/actuator/health/readiness"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.components.redis.status").value("UP"))
                .andExpect(jsonPath("$.components.redis.details.required").value(true));
    }
}
