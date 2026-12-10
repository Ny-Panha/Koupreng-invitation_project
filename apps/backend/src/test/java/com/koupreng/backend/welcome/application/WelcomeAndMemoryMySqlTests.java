package com.koupreng.backend.welcome.application;

import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@EnabledIfEnvironmentVariable(named = "RUN_FLYWAY_INTEGRATION", matches = "true")
class WelcomeAndMemoryMySqlTests extends WelcomeAndMemoryIntegrationTests {

    @DynamicPropertySource
    static void mysqlProperties(DynamicPropertyRegistry properties) {
        String url = required("FLYWAY_TEST_DB_URL");
        if (!url.matches("jdbc:mysql://127\\.0\\.0\\.1:[0-9]+/koupreng_flyway_ci(?:\\?.*)?")) {
            throw new IllegalStateException("Welcome and Memories tests require the local disposable CI schema");
        }

        properties.add("spring.datasource.url", () -> url);
        properties.add("spring.datasource.username", () -> required("FLYWAY_TEST_DB_USERNAME"));
        properties.add("spring.datasource.password", () -> required("FLYWAY_TEST_DB_PASSWORD"));
        properties.add("spring.datasource.driver-class-name", () -> "com.mysql.cj.jdbc.Driver");
        properties.add("spring.jpa.database-platform", () -> "org.hibernate.dialect.MySQLDialect");
        properties.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        properties.add("spring.flyway.enabled", () -> true);
        properties.add("spring.flyway.validate-on-migrate", () -> true);
        properties.add("spring.flyway.baseline-on-migrate", () -> false);
    }

    private static String required(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException(name + " is required for the V6.1 MySQL tests");
        }
        return value;
    }
}
