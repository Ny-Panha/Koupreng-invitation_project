package com.koupreng.backend.template.application;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.koupreng.backend.subscription.domain.Subscription;
import com.koupreng.backend.subscription.domain.SubscriptionPackage;
import com.koupreng.backend.subscription.infrastructure.persistence.SubscriptionPackageRepository;
import com.koupreng.backend.subscription.infrastructure.persistence.SubscriptionRepository;
import com.koupreng.backend.user.domain.AppUser;
import com.koupreng.backend.user.domain.Role;
import com.koupreng.backend.user.infrastructure.persistence.AppUserRepository;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.sql.DriverManager;
import java.time.Instant;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Full Admin-to-User unified template lifecycle verification on an isolated MySQL schema. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@EnabledIfEnvironmentVariable(named = "RUN_FLYWAY_INTEGRATION", matches = "true")
class CreativeEcosystemMySqlTests {

    private static final String SCHEMA = "koupreng_eco_test_" + UUID.randomUUID().toString().replace("-", "");
    private static boolean created;
    private static final ObjectMapper JSON = new ObjectMapper();

    @Autowired
    MockMvc mvc;

    @Autowired
    AppUserRepository users;

    @Autowired
    SubscriptionPackageRepository packages;

    @Autowired
    SubscriptionRepository subscriptions;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) throws Exception {
        String server = required("FLYWAY_TEST_DB_URL");
        if (!server.startsWith("jdbc:mysql://") || !SCHEMA.matches("koupreng_eco_test_[a-f0-9]{32}")) {
            throw new IllegalStateException("Requires a disposable MySQL schema");
        }
        try (var connection = DriverManager.getConnection(server, required("FLYWAY_TEST_DB_USERNAME"), required("FLYWAY_TEST_DB_PASSWORD"));
             var sql = connection.createStatement()) {
            sql.execute("CREATE DATABASE `" + SCHEMA + "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
            created = true;
        }
        int start = server.indexOf('/', "jdbc:mysql://".length());
        int query = server.indexOf('?');
        String url = server.substring(0, start + 1) + SCHEMA + (query < 0 ? "" : server.substring(query));
        registry.add("spring.datasource.url", () -> url);
        registry.add("spring.datasource.username", () -> required("FLYWAY_TEST_DB_USERNAME"));
        registry.add("spring.datasource.password", () -> required("FLYWAY_TEST_DB_PASSWORD"));
        registry.add("spring.datasource.driver-class-name", () -> "com.mysql.cj.jdbc.Driver");
        registry.add("spring.flyway.enabled", () -> true);
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        registry.add("spring.jpa.properties.hibernate.boot.allow_jdbc_metadata_access", () -> true);
    }

    @AfterAll
    static void cleanup() throws Exception {
        if (!created) return;
        try (var connection = DriverManager.getConnection(required("FLYWAY_TEST_DB_URL"), required("FLYWAY_TEST_DB_USERNAME"), required("FLYWAY_TEST_DB_PASSWORD"));
             var sql = connection.createStatement()) {
            sql.execute("DROP DATABASE `" + SCHEMA + "`");
        }
    }

    @ParameterizedTest
    @CsvSource({
        "creative-botanical-heritage, Royal Botanical Heritage, FLORAL, botanical-cinematic",
        "creative-pink-palace-editorial, Pink Palace Editorial, LUXURY, palace-editorial"
    })
    void seededTemplateIsFeaturedEditableAndUsableWithPremiumAccess(
            String code, String name, String category, String openingStyle) throws Exception {
        String detail = mvc.perform(get("/api/v1/templates/slug/" + code))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.featured").value(true))
                .andExpect(jsonPath("$.data.premium").value(true))
                .andExpect(jsonPath("$.data.checkoutEligible").value(false))
                .andExpect(jsonPath("$.data.creativeVersionNumber").value(1))
                .andExpect(jsonPath("$.data.creativeDocument", containsString(openingStyle)))
                .andReturn().getResponse().getContentAsString();
        JsonNode template = JSON.readTree(detail).path("data");
        long id = template.path("id").asLong();
        long versionId = template.path("creativeVersionId").asLong();
        assertTrue(versionId > 0);

        mvc.perform(get("/api/v1/templates"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].code", hasItem(code)));
        mvc.perform(get("/api/v1/templates/browse").param("featured", "true").param("q", name))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].code").value(code));
        mvc.perform(get("/api/v1/templates/recommendations").param("eventType", "WEDDING").param("language", "KH"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].template.code", hasItem(code)));

        AppUser admin = new AppUser();
        admin.setEmail(code + "-admin@example.invalid");
        admin.setFullName(name + " Admin");
        admin.setRole(Role.ADMIN);
        users.saveAndFlush(admin);
        var adminSession = user(admin.getEmail()).roles("ADMIN");
        mvc.perform(get("/api/v1/admin/templates").with(adminSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].code", hasItem(code)));
        mvc.perform(get("/api/v1/admin/templates/creative/" + id).with(adminSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.document.opening.style").value(openingStyle))
                .andExpect(jsonPath("$.data.activeVersionId").value(versionId));
        mvc.perform(patch("/api/v1/admin/templates/creative/" + id + "/metadata").with(adminSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                            {"name":"%s","category":"%s","premium":true,"price":0,
                             "currency":"USD","supportedEventTypes":["WEDDING"],"supportedLanguages":["KH","EN","BOTH"]}
                            """.formatted(name, category)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.template.price").value(0));

        AppUser host = new AppUser();
        host.setEmail(code + "-host@example.invalid");
        host.setFullName(name + " Host");
        host.setRole(Role.USER);
        users.saveAndFlush(host);
        var hostSession = user(host.getEmail()).roles("USER");
        String accessPath = "/api/v1/me/templates/" + id + "/access";
        String invitation = """
            {"templateId":%d,"title":"%s Wedding","eventType":"WEDDING","languageMode":"BOTH",
             "eventDate":"2028-11-18","eventTime":"17:00","groomName":"Dara","brideName":"Maly",
             "venueName":"Garden Hall","venueAddress":"Phnom Penh","visibility":"PUBLIC"}
            """.formatted(id, name);
        mvc.perform(get(accessPath).with(hostSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.hasAccess").value(false));
        mvc.perform(post("/api/v1/invitations").with(hostSession).contentType(MediaType.APPLICATION_JSON).content(invitation))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("PACKAGE_FEATURE_REQUIRED"));

        var plan = new SubscriptionPackage();
        plan.setCode(code + "-plan");
        plan.setPackageName("Premium Templates Fixture");
        plan.setPrice(new BigDecimal("15.00"));
        plan.setPremiumTemplatesEnabled(true);
        packages.saveAndFlush(plan);
        var subscription = new Subscription();
        subscription.setUser(host);
        subscription.setSubscriptionPackage(plan);
        subscription.setStatus("ACTIVE");
        subscription.setActive(true);
        subscription.setPaymentStatus("PAID");
        subscription.setStartDate(Instant.now().minusSeconds(60));
        subscription.setEndDate(Instant.now().plusSeconds(3600));
        subscriptions.saveAndFlush(subscription);
        mvc.perform(get(accessPath).with(hostSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.hasAccess").value(true));
        String eventBody = mvc.perform(post("/api/v1/invitations").with(hostSession).contentType(MediaType.APPLICATION_JSON).content(invitation))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.creativeVersionId").value(versionId))
                .andExpect(jsonPath("$.data.creativeDocument", containsString(openingStyle)))
                .andReturn().getResponse().getContentAsString();
        JsonNode event = JSON.readTree(eventBody).path("data");
        String invitationPath = "/api/v1/invitations/" + event.path("id").asLong();
        String guestBody = mvc.perform(post(invitationPath + "/guests").with(hostSession).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"guestName\":\"Honored Guest\",\"seatCount\":1}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String guestToken = JSON.readTree(guestBody).path("data").path("inviteToken").asText();
        mvc.perform(patch(invitationPath + "/publish").with(hostSession)).andExpect(status().isOk());
        String guestPath = "/api/v1/public/invitations/" + event.path("slug").asText();
        mvc.perform(get(guestPath).param("token", guestToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.guest.guestName").value("Honored Guest"));
        mvc.perform(get(guestPath))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.guest").doesNotExist());
    }

    @Test
    void fullAdminStudioToHostInvitationLifecyclePreservesDraftIsolationAndVersionPinning() throws Exception {
        AppUser admin = new AppUser();
        admin.setEmail("eco-admin@example.invalid");
        admin.setFullName("Ecosystem Admin");
        admin.setRole(Role.ADMIN);
        users.saveAndFlush(admin);

        AppUser host = new AppUser();
        host.setEmail("eco-host@example.invalid");
        host.setFullName("Ecosystem Host");
        host.setRole(Role.USER);
        users.saveAndFlush(host);

        String code = "creative-eco-silk-02";
        String createPayload = """
            {
              "name": "Atelier Silk Specimen",
              "code": "%s",
              "category": "TRADITIONAL",
              "description": "Khmer bespoke silk specimen",
              "thumbnailUrl": "/creative-assets/essential-cover.webp",
              "premium": false,
              "price": 0,
              "currency": "USD",
              "supportedEventTypes": ["WEDDING"],
              "supportedLanguages": ["BOTH"]
            }
            """.formatted(code);

        // Unauthorized non-admin cannot create creative template or toggle featured
        mvc.perform(post("/api/v1/admin/templates/creative")
                        .with(user(host.getEmail()).roles("USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPayload))
                .andExpect(status().isForbidden());

        // 1. Admin creates draft creative template
        String createdBody = mvc.perform(post("/api/v1/admin/templates/creative")
                        .with(user(admin.getEmail()).roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.template.status").value("DRAFT"))
                .andReturn().getResponse().getContentAsString();
        JsonNode createdData = JSON.readTree(createdBody).path("data");
        long templateId = createdData.path("template").path("id").asLong();
        long rev0 = createdData.path("revision").asLong();

        // Draft stays hidden from public list, browse, and recommendations
        mvc.perform(get("/api/v1/templates"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].code", not(hasItem(code))));
        mvc.perform(get("/api/v1/templates/browse").param("q", code))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items.length()").value(0));
        mvc.perform(get("/api/v1/templates/recommendations").param("eventType", "WEDDING").param("language", "KH"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].template.code", not(hasItem(code))));

        // 2. Admin saves draft v1 content & validates
        String v1Doc = """
            {
              "revision": %d,
              "name": "Atelier Silk Specimen",
              "document": {
                "schemaVersion": 1,
                "rendererMode": "creative",
                "theme": { "background": "#f7f3e9", "color": "#242720", "accent": "#826338", "font": "serif" },
                "components": [
                  { "id": "cmp_hero", "type": "HERO_COVER", "props": { "text": "VersionOneHeadline", "textKm": "ចំណងជើងទី១" } }
                ]
              }
            }
            """.formatted(rev0);

        String savedBody = mvc.perform(put("/api/v1/admin/templates/creative/" + templateId)
                        .with(user(admin.getEmail()).roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(v1Doc))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        long rev1 = JSON.readTree(savedBody).path("data").path("revision").asLong();

        mvc.perform(post("/api/v1/admin/templates/creative/" + templateId + "/validate")
                        .with(user(admin.getEmail()).roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(v1Doc.replace("\"revision\": " + rev0, "\"revision\": " + rev1)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.valid").value(true));

        long versionBeforePublish = JSON.readTree(
                mvc.perform(get("/api/v1/templates/version")).andReturn().getResponse().getContentAsString()
        ).path("data").path("version").asLong();

        // 3. Publish v1 and feature on homepage
        String publishedBody = mvc.perform(post("/api/v1/admin/templates/creative/" + templateId + "/publish")
                        .with(user(admin.getEmail()).roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"revision\":" + rev1 + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.template.status").value("ACTIVE"))
                .andExpect(jsonPath("$.data.template.activeVersionNumber").value(1))
                .andReturn().getResponse().getContentAsString();
        long rev2 = JSON.readTree(publishedBody).path("data").path("revision").asLong();
        long activeV1Id = JSON.readTree(publishedBody).path("data").path("activeVersionId").asLong();

        mvc.perform(patch("/api/v1/admin/templates/" + templateId + "/featured")
                        .with(user(admin.getEmail()).roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"featured\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.featured").value(true));

        long versionAfterPublish = JSON.readTree(
                mvc.perform(get("/api/v1/templates/version")).andReturn().getResponse().getContentAsString()
        ).path("data").path("version").asLong();
        assertTrue(versionAfterPublish > versionBeforePublish, "Catalog version must increment after publish/featured update");

        // Appears in public list, featured browse, BOTH->KH/EN recommendations
        mvc.perform(get("/api/v1/templates"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].code", hasItem(code)));
        mvc.perform(get("/api/v1/templates/browse").param("featured", "true").param("q", code).param("lang", "KH"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].code").value(code))
                .andExpect(jsonPath("$.data.items[0].featured").value(true))
                .andExpect(jsonPath("$.data.items[0].creativeVersionNumber").value(1));
        mvc.perform(get("/api/v1/templates/recommendations").param("eventType", "WEDDING").param("language", "EN"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].template.code", hasItem(code)));

        // 4. Host creates event with published template -> pins to v1
        String invitationPayload = """
            {
              "templateId": %d,
              "title": "Dara & Sokha Wedding",
              "eventType": "WEDDING",
              "eventDate": "2027-01-15",
              "languageMode": "BOTH"
            }
            """.formatted(templateId);
        String createdInviteBody = mvc.perform(post("/api/v1/invitations")
                        .with(user(host.getEmail()).roles("USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invitationPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.creativeVersionId").value(activeV1Id))
                .andExpect(jsonPath("$.data.creativeDocument", containsString("VersionOneHeadline")))
                .andReturn().getResponse().getContentAsString();
        long invitationId = JSON.readTree(createdInviteBody).path("data").path("id").asLong();

        // 5. Admin edits & saves unpublished v2 draft -> public catalog STILL serves v1
        String v2DraftDoc = """
            {
              "revision": %d,
              "name": "Atelier Silk Specimen",
              "document": {
                "schemaVersion": 1,
                "rendererMode": "creative",
                "theme": { "background": "#f7f3e9", "color": "#242720", "accent": "#826338", "font": "serif" },
                "components": [
                  { "id": "cmp_hero", "type": "HERO_COVER", "props": { "text": "UnpublishedDraftV2Text", "textKm": "សេចក្ដីព្រាងទី២" } }
                ]
              }
            }
            """.formatted(rev2);
        String v2SavedBody = mvc.perform(put("/api/v1/admin/templates/creative/" + templateId)
                        .with(user(admin.getEmail()).roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(v2DraftDoc))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        long rev3 = JSON.readTree(v2SavedBody).path("data").path("revision").asLong();

        String publicAfterDraft = mvc.perform(get("/api/v1/templates/" + templateId))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(publicAfterDraft.contains("VersionOneHeadline"));
        assertTrue(!publicAfterDraft.contains("UnpublishedDraftV2Text"), "Unpublished draft must never leak to public catalog");

        // 6. Publish v2 -> catalog now serves v2 while existing invitation preserves v1!
        String v2PublishedBody = mvc.perform(post("/api/v1/admin/templates/creative/" + templateId + "/publish")
                        .with(user(admin.getEmail()).roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"revision\":" + rev3 + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.template.activeVersionNumber").value(2))
                .andReturn().getResponse().getContentAsString();
        long activeV2Id = JSON.readTree(v2PublishedBody).path("data").path("activeVersionId").asLong();
        assertNotEquals(activeV1Id, activeV2Id);

        mvc.perform(get("/api/v1/templates/" + templateId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.creativeVersionNumber").value(2))
                .andExpect(jsonPath("$.data.creativeDocument", containsString("UnpublishedDraftV2Text")));

        String existingInviteBody = mvc.perform(get("/api/v1/invitations/" + invitationId)
                        .with(user(host.getEmail()).roles("USER")))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode existingInvite = JSON.readTree(existingInviteBody).path("data");
        assertEquals(activeV1Id, existingInvite.path("creativeVersionId").asLong(), "Existing invitation stays pinned to v1");
        assertTrue(existingInvite.path("creativeDocument").asText().contains("VersionOneHeadline"));

        // 7. Deactivate -> excluded from public catalog & new event assignment rejected, existing invitation intact
        mvc.perform(patch("/api/v1/admin/templates/" + templateId + "/deactivate")
                        .with(user(admin.getEmail()).roles("ADMIN")))
                .andExpect(status().isOk());

        mvc.perform(get("/api/v1/templates/" + templateId)).andExpect(status().isNotFound());
        mvc.perform(post("/api/v1/invitations")
                        .with(user(host.getEmail()).roles("USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invitationPayload))
                .andExpect(status().is4xxClientError());
        mvc.perform(get("/api/v1/invitations/" + invitationId)
                        .with(user(host.getEmail()).roles("USER")))
                .andExpect(status().isOk());
    }

    private static String required(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) throw new IllegalStateException(name + " is required");
        return value;
    }
}
