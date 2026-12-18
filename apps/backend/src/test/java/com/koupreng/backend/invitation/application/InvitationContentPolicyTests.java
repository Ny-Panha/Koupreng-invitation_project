package com.koupreng.backend.invitation.application;

import static org.assertj.core.api.Assertions.*;
import org.junit.jupiter.api.Test;

class InvitationContentPolicyTests {
    @Test void acceptsExplicitNoIconWithoutChangingStableProgramFields() {
        assertThatCode(() -> InvitationContentPolicy.validate("""
            {"schedule":[{"id":"ceremony-stable","title":"Family gathering","iconKey":"none","time":""}]}
            """)).doesNotThrowAnyException();
        assertThatThrownBy(() -> InvitationContentPolicy.validate("""
            {"schedule":[{"id":"ceremony-stable","iconKey":"script"}]}
            """)).hasMessageContaining("program dates");
    }
    @Test void preservesSpecializedWeddingCeremonyArtworkKeys() {
        String content = """
            {"schedule":[{"iconKey":"areca"},{"iconKey":"procession"},{"iconKey":"rings"},{"iconKey":"hair"},{"iconKey":"union"}]}
            """;
        assertThat(InvitationContentPolicy.sanitizeAndValidate(content))
            .contains("\"areca\"", "\"procession\"", "\"rings\"", "\"hair\"", "\"union\"");
    }
    @Test void downgradePreservesExistingBrandingButNewLogosRequireCapability() {
        String existing = "{\"brandMarkUrl\":\"/uploads/one.png\"}";
        assertThat(InvitationContentPolicy.addsCustomBranding(existing, existing)).isFalse();
        assertThat(InvitationContentPolicy.addsCustomBranding(existing, "{}")).isFalse();
        assertThat(InvitationContentPolicy.addsCustomBranding(null, existing)).isTrue();
        assertThat(InvitationContentPolicy.addsCustomBranding("{malformed-json", "{\"brandMarkUrl\":\"\"}")).isFalse();
        assertThat(InvitationContentPolicy.addsCustomBranding("{malformed-json", "{\"brandMarkUrl\":\"/uploads/new.png\"}")).isTrue();
    }
    @Test void validatesCalendarDaysWithoutChangingLegacyText() {
        assertThatCode(() -> InvitationContentPolicy.validate("{\"schedule\":[{\"date\":\"2028-02-29\",\"day\":2,\"time\":\"៥:០០ ល្ងាច\"}]}" )).doesNotThrowAnyException();
        for (String content : new String[]{"{", "[]", "{\"schedule\":{}}", "{\"schedule\":[{\"date\":\"2027-02-29\"}]}", "{\"schedule\":[{\"day\":31}]}"})
            assertThatThrownBy(() -> InvitationContentPolicy.validate(content)).hasMessageContaining("program dates");
        assertThatCode(() -> InvitationContentPolicy.validate("{\"schedule\":[{\"time\":\"៥:០០ ល្ងាច\",\"dayTitle\":\"Legacy\"}]}" )).doesNotThrowAnyException();
    }
    @Test void acceptsAdditiveMultiDaySettingsAndUnknownExtensions() {
        assertThatCode(() -> InvitationContentPolicy.validate("""
            {"programDays":[{"id":"a","date":"2028-02-29","titleEn":"Our day","extension":42}],
             "schedule":[{"id":"one","day":3,"dayId":"a","title":"ពិធី","enabled":false}],
             "eventDate":"2028-02-29","eventTime":"07:30","eventTimezone":"Asia/Phnom_Penh",
             "saveTheDate":{"enabled":true,"showCalendar":true,"numerals":"khmer","countdownStyle":"circles"},"futureField":{"keep":true}}
            """)).doesNotThrowAnyException();
    }
    @Test void rejectsMalformedMetadataOversizedTextInvalidZonesAndDstGaps() {
        for (String content : new String[]{
            "{\"programDays\":{}}", "{\"programDays\":[{\"id\":\"a\"},{\"id\":\"a\"}]}",
            "{\"schedule\":[{\"dayId\":\"orphan\"}]}", "{\"schedule\":[{\"title\":{}}]}",
            "{\"saveTheDate\":{\"showCalendar\":\"yes\"}}", "{\"eventTimezone\":\"Not/AZone\"}",
            "{\"eventDate\":\"2027-03-14\",\"eventTime\":\"02:30\",\"eventTimezone\":\"America/New_York\"}",
            "{\"eventDate\":\"2027-01-01\",\"eventTime\":\"17:00\",\"eventEndTime\":\"16:00\"}",
            "{\"schedule\":[{\"title\":\"" + "x".repeat(501) + "\"}]}"})
            assertThatThrownBy(() -> InvitationContentPolicy.validate(content)).hasMessageContaining("program dates");
    }

    @Test void sanitizeStripsDeprecatedAgendaFieldsAndValidatesEventMenu() {
        String sanitized = InvitationContentPolicy.sanitizeAndValidate("""
            {
              "schedule": [
                {
                  "id": "ceremony-1",
                  "title": "ពិធីសូត្រមន្ត",
                  "time": "07:00",
                  "iconKey": "blessing",
                  "location": "Deprecated per-row location",
                  "locationEn": "Deprecated English location",
                  "description": "Deprecated description",
                  "descriptionEn": "Deprecated English description"
                }
              ],
              "eventMenuV1": {
                "enabled": true,
                "titleEn": "Banquet Menu",
                "items": [
                  { "id": "dish-1", "category": "cambodian", "iconKey": "fish-amok", "nameKm": "អាម៉ុកត្រី", "nameEn": "Fish Amok", "enabled": true }
                ]
              }
            }
            """);
        assertThat(sanitized).contains("ceremony-1").contains("fish-amok");
        assertThat(sanitized).doesNotContain("Deprecated");
        assertThatThrownBy(() -> InvitationContentPolicy.sanitizeAndValidate("""
            {"eventMenuV1":{"items":[{"id":"bad","iconKey":"javascript:alert(1)"}]}}
            """)).hasMessageContaining("menu items");
    }
}
