package com.koupreng.backend.admin.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.MockMvcPrint;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc(print = MockMvcPrint.NONE)
@EnabledIfEnvironmentVariable(named = "RUN_FLYWAY_INTEGRATION", matches = "true")
class CustomerAccessMySqlTests {
    private static final String CUSTOMERS = "/api/v1/admin/customers";
    private static final String ENTITLEMENTS = "/api/v1/me/entitlements";
    private final ObjectMapper json = new ObjectMapper();

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder encoder;

    @DynamicPropertySource
    static void mysql(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("FLYWAY_TEST_DB_URL"));
        registry.add("spring.datasource.username", () -> System.getenv("FLYWAY_TEST_DB_USERNAME"));
        registry.add("spring.datasource.password", () -> System.getenv("FLYWAY_TEST_DB_PASSWORD"));
        registry.add("spring.datasource.driver-class-name", () -> "com.mysql.cj.jdbc.Driver");
        registry.add("spring.flyway.enabled", () -> true);
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        registry.add("spring.jpa.properties.hibernate.boot.allow_jdbc_metadata_access", () -> true);
    }

    @Test
    void customerActivationAndGrantsUseTheActualUserAndEntitlementApis() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String adminEmail = "silk-operator-" + suffix + "@example.test";
        String adminPassword = "Fixture-" + UUID.randomUUID();
        jdbc.update("""
                INSERT INTO users(full_name,email,password_hash,role,status,created_at,updated_at)
                VALUES('V10 fixture operator',?,?,'ADMIN','ACTIVE',UTC_TIMESTAMP(6),UTC_TIMESTAMP(6))
                """, adminEmail, encoder.encode(adminPassword));
        String adminToken = login(adminEmail, adminPassword).get("accessToken").asText();
        mvc.perform(get(CUSTOMERS + "/grant-catalog").header("Authorization", bearer(adminToken)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data").isArray());
        long premium = plan("PREMIUM");
        String localPhone = String.format(Locale.ROOT, "09%07d", Math.floorMod(suffix.hashCode(), 10_000_000));
        Map<String, Object> input = Map.of("fullName", "V10 phone fixture", "phone", localPhone,
                "packageId", premium, "durationDays", 45, "grantReason", "V10 access verification",
                "idempotencyKey", suffix);
        JsonNode receipt = body(send(post(CUSTOMERS), adminToken, input).andExpect(status().isCreated())
                .andExpect(header().string("Cache-Control", "no-store")));
        long userId = receipt.at("/data/customer/id").asLong();
        assertThat(receipt.at("/data/customer/role").asText()).isEqualTo("USER");
        assertThat(receipt.at("/data/customer/email").isNull()).isTrue();
        assertThat(receipt.at("/data/subscription/paymentStatus").asText()).isEqualTo("NOT_REQUIRED");
        mvc.perform(get(CUSTOMERS).param("search", localPhone.substring(1)).param("role", "USER").param("size", "1")
                        .header("Authorization", bearer(adminToken))).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.total").value(1))
                .andExpect(jsonPath("$.data.accounts[0].activePlanCode").value("PREMIUM"));
        String temporary = receipt.at("/data/temporaryPassword").asText();
        String encoded = jdbc.queryForObject("SELECT password_hash FROM users WHERE user_id=?", String.class, userId);
        assertThat(encoder.matches(temporary, encoded)).isTrue();
        assertThat(temporary.equals(encoded)).isFalse();
        send(post(CUSTOMERS), adminToken, input).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.replayed").value(true)).andExpect(jsonPath("$.data.temporaryPassword").doesNotExist());
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*) FROM subscriptions WHERE user_id=? AND paid_amount IS NULL
                AND payway_transaction_id IS NULL AND payment_status='NOT_REQUIRED' AND grant_source='ADMIN_GRANT'
                """, Integer.class, userId)).isEqualTo(1);
        String orderCode = receipt.at("/data/subscription/orderCode").asText();
        mvc.perform(get("/api/v1/admin/payments/{code}/evidence", orderCode).header("Authorization", bearer(adminToken)))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/admin/reports/management/subscriptions").param("source", "ADMIN_GRANT")
                        .header("Authorization", bearer(adminToken)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.rows[0].source").value("ADMIN_GRANT"));

        JsonNode pending = login(localPhone, temporary);
        String restricted = pending.get("accessToken").asText();
        assertThat(pending.at("/user/mustChangePassword").asBoolean()).isTrue();
        mvc.perform(get(ENTITLEMENTS).header("Authorization", bearer(restricted))).andExpect(status().isForbidden());
        String newPassword = "Customer-" + UUID.randomUUID();
        send(post("/api/auth/change-password"), restricted,
                Map.of("currentPassword", temporary, "newPassword", newPassword)).andExpect(status().isOk());
        send(post("/api/auth/login"), null, Map.of("identifier", localPhone, "password", temporary))
                .andExpect(status().isUnauthorized());
        String customerToken = login(localPhone, newPassword).get("accessToken").asText();
        expectPlan(customerToken, "PREMIUM", "ADMIN_GRANT");
        send(post(CUSTOMERS), customerToken, Map.of("fullName", "Forbidden", "email", "forbidden@example.test"))
                .andExpect(status().isForbidden());

        String grants = CUSTOMERS + "/" + userId + "/subscription-grants";
        send(post(grants), adminToken, Map.of("action", "GRANT_IMMEDIATE", "packageId", plan("BASIC"),
                "startDate", java.time.Instant.now().plusSeconds(86_400).toString(),
                "reason", "Overlapping grant verification", "durationDays", 30)).andExpect(status().isConflict());
        for (String code : new String[]{"PRO", "BASIC"}) {
            send(post(grants), adminToken, Map.of("action", "DOWNGRADE", "packageId", plan(code),
                    "reason", "V10 downgrade verification", "durationDays", 30)).andExpect(status().isOk());
            expectPlan(customerToken, code, "ADMIN_GRANT");
        }
        send(post(grants), adminToken, Map.of("action", "EXTEND", "reason", "V10 extension verification", "durationDays", 5))
                .andExpect(status().isOk());
        send(post(grants), adminToken, Map.of("action", "REVOKE", "reason", "V10 revocation verification"))
                .andExpect(status().isOk());
        expectPlan(customerToken, "FREE", "CONFIGURED_FREE_PACKAGE");

        JsonNode scheduled = body(send(post(grants), adminToken, Map.of("action", "GRANT_IMMEDIATE",
                "packageId", plan("PRO"), "durationDays", 10, "reason", "Future access verification",
                "startDate", java.time.Instant.now().plusSeconds(86_400).toString())).andExpect(status().isOk()));
        assertThat(scheduled.at("/data/status").asText()).isEqualTo("SCHEDULED");
        expectPlan(customerToken, "FREE", "CONFIGURED_FREE_PACKAGE");
        long scheduledId = scheduled.at("/data/id").asLong();
        jdbc.update("UPDATE subscriptions SET start_date=DATE_SUB(UTC_TIMESTAMP(6), INTERVAL 1 DAY) WHERE subscription_id=?",
                scheduledId);
        expectPlan(customerToken, "PRO", "ADMIN_GRANT");
        jdbc.update("UPDATE subscriptions SET end_date=DATE_SUB(UTC_TIMESTAMP(6), INTERVAL 1 HOUR) WHERE subscription_id=?",
                scheduledId);
        expectPlan(customerToken, "FREE", "CONFIGURED_FREE_PACKAGE");
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM subscriptions WHERE user_id=? AND payment_status='PAID'",
                Integer.class, userId)).isZero();

        String resetEndpoint = CUSTOMERS + "/" + userId + "/activation-reset";
        send(post(resetEndpoint), customerToken, Map.of("reason", "Unauthorized recovery")).andExpect(status().isForbidden());
        JsonNode reset = body(send(post(resetEndpoint), adminToken, Map.of("reason", "Verified customer recovery"))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store")));
        mvc.perform(get(ENTITLEMENTS).header("Authorization", bearer(customerToken))).andExpect(status().isUnauthorized());
        send(post("/api/auth/login"), null, Map.of("identifier", localPhone, "password", newPassword))
                .andExpect(status().isUnauthorized());
        assertThat(login(localPhone, reset.at("/data/temporaryPassword").asText()).at("/user/mustChangePassword").asBoolean()).isTrue();
    }

    @Test
    void customerWithBothIdentifiersCanSignInThroughEitherAndCannotBeDuplicated() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String adminEmail = "silk-dual-operator-" + suffix + "@example.test";
        String adminPassword = "Fixture-" + UUID.randomUUID();
        jdbc.update("""
                INSERT INTO users(full_name,email,password_hash,role,status,created_at,updated_at)
                VALUES('V10 dual identity operator',?,?,'ADMIN','ACTIVE',UTC_TIMESTAMP(6),UTC_TIMESTAMP(6))
                """, adminEmail, encoder.encode(adminPassword));
        String adminToken = login(adminEmail, adminPassword).get("accessToken").asText();
        String email = "silk-dual-" + suffix + "@example.test";
        String phone = String.format(Locale.ROOT, "08%07d", Math.floorMod(suffix.hashCode(), 10_000_000));
        var credential = Map.of("fullName", "V10 dual identity customer", "email", email, "phone", phone, "role", "ADMIN");
        JsonNode result = body(send(post(CUSTOMERS), adminToken, credential).andExpect(status().isCreated()));
        assertThat(result.at("/data/customer/role").asText()).isEqualTo("USER");
        String temporary = result.at("/data/temporaryPassword").asText();
        assertThat(login(email, temporary).at("/user/id").asLong())
                .isEqualTo(login(phone, temporary).at("/user/id").asLong());
        send(post(CUSTOMERS), adminToken, Map.of("fullName", "Duplicate email", "email", email.toUpperCase(Locale.ROOT)))
                .andExpect(status().isConflict());
        send(post(CUSTOMERS), adminToken, Map.of("fullName", "Duplicate phone", "phone", "+855" + phone.substring(1)))
                .andExpect(status().isConflict());
        send(post(CUSTOMERS), adminToken, Map.of("fullName", "Invalid phone", "phone", "987"))
                .andExpect(status().isBadRequest());
        String concurrentEmail = "silk-concurrent-" + suffix + "@example.test";
        var concurrentPayload = Map.of("fullName", "V10 concurrent customer", "email", concurrentEmail);
        try (var workers = Executors.newFixedThreadPool(2)) {
            var first = workers.submit(() -> send(post(CUSTOMERS), adminToken, concurrentPayload)
                    .andReturn().getResponse().getStatus());
            var second = workers.submit(() -> send(post(CUSTOMERS), adminToken, concurrentPayload)
                    .andReturn().getResponse().getStatus());
            assertThat(new Integer[]{first.get(), second.get()}).containsExactlyInAnyOrder(201, 409);
        }
    }

    @Test
    void concurrentGrantReplayCreatesOneRowAndConflictingSchedulesCannotOverlap() throws Exception {
        String suffix = UUID.randomUUID().toString();
        String adminToken = createAdministrator(suffix);
        JsonNode receipt = body(send(post(CUSTOMERS), adminToken,
                Map.of("fullName", "Concurrent plan fixture", "email", "concurrent-" + suffix + "@example.test"))
                .andExpect(status().isCreated()));
        long customerId = receipt.at("/data/customer/id").asLong();
        String grants = CUSTOMERS + "/" + customerId + "/subscription-grants";
        var firstGrant = Map.of("action", "GRANT_IMMEDIATE", "packageId", plan("BASIC"), "durationDays", 14,
                "reason", "Verify concurrent retries", "idempotencyKey", suffix);

        try (var workers = Executors.newFixedThreadPool(2)) {
            var start = new CountDownLatch(1);
            var task = (java.util.concurrent.Callable<Long>) () -> {
                assertThat(start.await(5, TimeUnit.SECONDS)).isTrue();
                return body(send(post(grants), adminToken, firstGrant).andExpect(status().isOk())).at("/data/id").asLong();
            };
            var one = workers.submit(task);
            var two = workers.submit(task);
            start.countDown();
            assertThat(one.get(15, TimeUnit.SECONDS)).isPositive().isEqualTo(two.get(15, TimeUnit.SECONDS));

            var scheduleStart = new CountDownLatch(1);
            var schedule = (java.util.concurrent.Callable<Integer>) () -> {
                assertThat(scheduleStart.await(5, TimeUnit.SECONDS)).isTrue();
                return send(post(grants), adminToken, Map.of("action", "SCHEDULE_AFTER_CURRENT",
                        "packageId", plan("PRO"), "durationDays", 7, "reason", "Verify schedule concurrency",
                        "idempotencyKey", UUID.randomUUID().toString())).andReturn().getResponse().getStatus();
            };
            var scheduleOne = workers.submit(schedule);
            var scheduleTwo = workers.submit(schedule);
            scheduleStart.countDown();
            assertThat(new Integer[]{scheduleOne.get(15, TimeUnit.SECONDS), scheduleTwo.get(15, TimeUnit.SECONDS)})
                    .containsExactlyInAnyOrder(200, 409);
        }

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM subscriptions WHERE user_id=? AND active_slot=1",
                Integer.class, customerId)).isEqualTo(1);
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*) FROM subscriptions WHERE user_id=? AND status='SCHEDULED'
                AND payment_status='NOT_REQUIRED' AND paid_amount IS NULL AND payway_transaction_id IS NULL
                """, Integer.class, customerId)).isEqualTo(1);
    }

    @Test
    void expiredCredentialsAreRejectedAndPaidAccessSurvivesScheduledGrantRevocation() throws Exception {
        String suffix = UUID.randomUUID().toString();
        String adminToken = createAdministrator(suffix);
        String email = "access-" + suffix + "@example.test";
        JsonNode receipt = body(send(post(CUSTOMERS), adminToken,
                Map.of("fullName", "Paid priority fixture", "email", email)).andExpect(status().isCreated()));
        long customerId = receipt.at("/data/customer/id").asLong();
        jdbc.update("UPDATE users SET temp_password_expires_at=DATE_SUB(UTC_TIMESTAMP(6), INTERVAL 1 SECOND) WHERE user_id=?",
                customerId);
        send(post("/api/auth/login"), null, Map.of("identifier", email, "password", receipt.at("/data/temporaryPassword").asText()))
                .andExpect(status().isUnauthorized());
        JsonNode recovered = body(send(post(CUSTOMERS + "/" + customerId + "/activation-reset"), adminToken,
                Map.of("reason", "Verify expired access recovery")).andExpect(status().isOk()));
        String password = recovered.at("/data/temporaryPassword").asText();
        String pendingToken = login(email, password).get("accessToken").asText();
        String permanentPassword = "Permanent-" + suffix;
        send(post("/api/auth/change-password"), pendingToken, Map.of("currentPassword", password, "newPassword", permanentPassword))
                .andExpect(status().isOk());
        String token = login(email, permanentPassword).get("accessToken").asText();

        String paidOrder = "FIXTURE-" + suffix;
        jdbc.update("""
                INSERT INTO subscriptions(user_id,package_id,order_code,start_date,end_date,payment_status,
                    status,is_active,amount,paid_amount,currency,created_at,paid_at,grant_source)
                VALUES(?,?,?,DATE_SUB(UTC_TIMESTAMP(6), INTERVAL 1 DAY),DATE_ADD(UTC_TIMESTAMP(6), INTERVAL 7 DAY),
                    'PAID','ACTIVE',true,25,25,'USD',UTC_TIMESTAMP(6),UTC_TIMESTAMP(6),'PAID_ORDER')
                """, customerId, plan("PRO"), paidOrder);
        expectPlan(token, "PRO", "PAID_SUBSCRIPTION");

        String grants = CUSTOMERS + "/" + customerId + "/subscription-grants";
        send(post(grants), adminToken, Map.of("action", "GRANT_IMMEDIATE", "packageId", plan("PREMIUM"),
                "reason", "Verify paid access protection")).andExpect(status().isConflict());
        send(post(grants), adminToken, Map.of("action", "EXTEND", "durationDays", 10,
                "reason", "Verify paid extension protection")).andExpect(status().isConflict());
        var schedule = Map.of("action", "SCHEDULE_AFTER_CURRENT", "packageId", plan("PREMIUM"), "durationDays", 10,
                "reason", "Verify paid and complimentary continuity");
        JsonNode queued = body(send(post(grants), adminToken, schedule).andExpect(status().isOk()));
        assertThat(queued.at("/data/status").asText()).isEqualTo("SCHEDULED");
        expectPlan(token, "PRO", "PAID_SUBSCRIPTION");
        send(post(grants), adminToken, Map.of("action", "REVOKE", "reason", "Withdraw future complimentary access"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("REVOKED"))
                .andExpect(jsonPath("$.data.id").value(queued.at("/data/id").asLong()));
        expectPlan(token, "PRO", "PAID_SUBSCRIPTION");

        JsonNode replacement = body(send(post(grants), adminToken, schedule).andExpect(status().isOk()));
        long grantId = replacement.at("/data/id").asLong();
        jdbc.update("UPDATE subscriptions SET end_date=DATE_SUB(UTC_TIMESTAMP(6), INTERVAL 1 SECOND) WHERE order_code=?", paidOrder);
        jdbc.update("UPDATE subscriptions SET start_date=DATE_SUB(UTC_TIMESTAMP(6), INTERVAL 1 SECOND) WHERE subscription_id=?", grantId);
        expectPlan(token, "PREMIUM", "ADMIN_GRANT");
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM subscriptions WHERE user_id=? AND payment_status='PAID'",
                Integer.class, customerId)).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT paid_amount FROM subscriptions WHERE order_code=?", java.math.BigDecimal.class, paidOrder))
                .isEqualByComparingTo("25.00");
    }

    private String createAdministrator(String suffix) throws Exception {
        String email = "operator-" + suffix + "@example.test";
        String password = "Fixture-" + UUID.randomUUID();
        jdbc.update("""
                INSERT INTO users(full_name,email,password_hash,role,status,created_at,updated_at)
                VALUES('V10.1 fixture operator',?,?,'ADMIN','ACTIVE',UTC_TIMESTAMP(6),UTC_TIMESTAMP(6))
                """, email, encoder.encode(password));
        return login(email, password).get("accessToken").asText();
    }

    private long plan(String code) {
        return jdbc.queryForObject("SELECT package_id FROM packages WHERE code=? AND active=true", Long.class, code);
    }

    private JsonNode login(String identifier, String password) throws Exception {
        return body(send(post("/api/auth/login"), null, Map.of("identifier", identifier, "password", password))
                .andExpect(status().isOk()));
    }

    private void expectPlan(String token, String code, String source) throws Exception {
        mvc.perform(get(ENTITLEMENTS).header("Authorization", bearer(token))).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.packagePlan.code").value(code))
                .andExpect(jsonPath("$.data.source").value(source));
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object payload) throws Exception {
        if (token != null) request.header("Authorization", bearer(token));
        return mvc.perform(request.contentType("application/json").content(json.writeValueAsBytes(payload)));
    }

    private JsonNode body(ResultActions response) throws Exception {
        return json.readTree(response.andReturn().getResponse().getContentAsByteArray());
    }

    private String bearer(String token) {
        return "Bearer " + token;
    }
}
