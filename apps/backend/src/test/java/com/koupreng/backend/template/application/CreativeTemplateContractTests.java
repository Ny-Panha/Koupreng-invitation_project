package com.koupreng.backend.template.application;

import com.koupreng.backend.shared.exception.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CreativeTemplateContractTests {
    private static final String VALID = """
            {"schemaVersion":1,"rendererMode":"creative","theme":{"background":"#f7f3e9"},
             "host":{"accent":true,"visibility":true},"components":[
               {"id":"heading","type":"HEADING","props":{"binding":"guest.name"},
                "hostCanHide":true,"motion":{"preset":"rise","duration":600,"trigger":"open"}},
               {"id":"details","type":"EVENT_DETAILS","props":{}}
             ]}
            """;

    @Test
    void draftMayBeEmptyButPublicationRequiresAComponent() {
        var blank = CreativeTemplateContract.emptyDocument();
        CreativeTemplateContract.validate(blank, false, (kind, url) -> false);
        assertThatThrownBy(() -> CreativeTemplateContract.validate(blank, true, (kind, url) -> false))
                .isInstanceOf(ApiException.class);
    }

    @Test
    void acceptsTypedBindingsAndRejectsUnknownFieldsAndTypes() {
        CreativeTemplateContract.validate(CreativeTemplateContract.read(VALID), true, (kind, url) -> false);
        for (String invalid : java.util.List.of(
                VALID.replace("guest.name", "guest.email"),
                VALID.replace("EVENT_DETAILS", "UNSUPPORTED"),
                VALID.replace("background", "unknownProperty"),
                VALID.replace("\"details\"", "\"heading\""),
                VALID.replace("\"details\"", "\"constructor\""))) {
            assertThatThrownBy(() -> CreativeTemplateContract.validate(CreativeTemplateContract.read(invalid), true, (kind, url) -> false))
                    .isInstanceOf(ApiException.class);
        }
    }

    @Test
    void onlyAllowsAssetUrlsAcceptedByTheLibrary() {
        var document = CreativeTemplateContract.read("""
                {"schemaVersion":1,"rendererMode":"creative","theme":{},"components":[
                  {"id":"ornament","type":"CUSTOM_IMAGE","props":{"alt":"Ornament","asset":"/creative-assets/jasmine.webp"}}
                ]}
                """);
        CreativeTemplateContract.validate(document, true, (kind, url) -> "image".equals(kind) && CreativeTemplateContract.isBuiltInImage(url));
        assertThatThrownBy(() -> CreativeTemplateContract.validate(document, true, (kind, url) -> false))
                .isInstanceOf(ApiException.class);
    }

    @Test
    void validatesGateArtworkAndKeepsOldOpeningDocumentsReadable() {
        var document = CreativeTemplateContract.emptyDocument();
        var opening = document.putObject("opening").put("enabled", true).put("artwork", "/creative-assets/garden-envelope.webp");
        CreativeTemplateContract.validate(document, false, (kind, url) -> CreativeTemplateContract.isBuiltInImage(url));

        opening.put("style", "ceremonial-gate").put("gateArtwork", "/creative-assets/ceremonial-gate.webp");
        CreativeTemplateContract.validate(document, false, (kind, url) -> CreativeTemplateContract.isBuiltInImage(url));

        opening.put("style", "unsupported");
        assertThatThrownBy(() -> CreativeTemplateContract.validate(document, false, (kind, url) -> true))
                .isInstanceOfSatisfying(ApiException.class, error -> assertThat(error.getDetails()).containsEntry("path", "opening.style"));
    }

    @Test
    void oliveRoyaleMigrationPublishesAValidReusableDesign() throws Exception {
        try (var migration = getClass().getResourceAsStream("/db/migration/V80__register_angkor_olive_royale.sql")) {
            var sql = new String(migration.readAllBytes(), StandardCharsets.UTF_8);
            var prefix = "SET @angkor_olive_document = '";
            int start = sql.indexOf(prefix) + prefix.length();
            var document = CreativeTemplateContract.read(sql.substring(start, sql.indexOf("';", start)).replace("''", "'"));
            CreativeTemplateContract.validate(document, true,
                    (kind, url) -> "image".equals(kind) && CreativeTemplateContract.isBuiltInImage(url));
            assertThat(document.path("opening").path("style").asText()).isEqualTo("royal-silk");
            assertThat(document.path("opening").path("audioOnOpen").asBoolean()).isFalse();
            assertThat(document.path("components").valueStream().map(node -> node.path("type").asText()))
                    .contains("EVENT_FILM", "RSVP", "WISHES", "CLOSING");
        }
    }

    @Test
    void validatesPalaceStageTimingLayerUrlsAndMonogramOptions() {
        String palace = """
                {"schemaVersion":1,"rendererMode":"creative","theme":{},
                 "opening":{"enabled":true,"style":"palace-editorial","duration":8000},"components":[
                   {"id":"stage","type":"PALACE_STAGE","props":{"doorAngle":78,"doorStart":18,"doorEnd":42,"musicVolume":45,
                     "gardenEffects":true,"flowerCanopy":"/creative-assets/pink-palace-rose-canopy.webp",
                     "buttonArtwork":"/creative-assets/pink-palace-open-plate.webp"},"children":[
                     {"id":"left","type":"PALACE_LAYER","props":{"slot":"door-left","asset":"/creative-assets/pink-palace-door-left.webp"}},
                     {"id":"mark","type":"PALACE_MONOGRAM","props":{"layout":"intertwined","firstRotation":-8}}
                   ]}
                 ]}
                """;
        CreativeTemplateContract.validate(CreativeTemplateContract.read(palace), true,
                (kind, url) -> "image".equals(kind) && CreativeTemplateContract.isBuiltInImage(url));
        for (String invalid : java.util.List.of(
                palace.replace("\"doorAngle\":78", "\"doorAngle\":900"),
                palace.replace("\"duration\":8000", "\"duration\":90000"),
                palace.replace("/creative-assets/pink-palace-door-left.webp", "javascript:unsafe()"),
                palace.replace("pink-palace-open-plate.webp", "missing-plate.webp"),
                palace.replace("\"gardenEffects\":true", "\"gardenEffects\":\"true\""),
                palace.replace("intertwined", "unknown-layout"),
                palace.replace("\"mark\"", "\"left\""))) {
            assertThatThrownBy(() -> CreativeTemplateContract.validate(CreativeTemplateContract.read(invalid), true,
                    (kind, url) -> "image".equals(kind) && CreativeTemplateContract.isBuiltInImage(url)))
                    .isInstanceOf(ApiException.class);
        }
    }

    @Test
    void enforcesTierAndPublishedFieldPermissions() {
        String allowed = """
                {"creativeOverrides":{"accent":"#008080","hidden":["heading"]}}
                """;
        CreativeTemplateContract.validateOverrides(allowed, VALID, true);
        assertThatThrownBy(() -> CreativeTemplateContract.validateOverrides(allowed, VALID, false))
                .isInstanceOfSatisfying(ApiException.class, error -> assertThat(error.getStatus()).isEqualTo(HttpStatus.FORBIDDEN));
        assertThatThrownBy(() -> CreativeTemplateContract.validateOverrides(allowed.replace("heading", "details"), VALID, true))
                .isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> CreativeTemplateContract.validateOverrides("{\"creativeOverrides\":{\"motion\":false}}", VALID, true))
                .isInstanceOfSatisfying(ApiException.class, error -> assertThat(error.getStatus()).isEqualTo(HttpStatus.FORBIDDEN));
    }

    @Test
    void matchaBorderArtworkIsRestrictedToEntitledMatchaInvitations() {
        String matcha = VALID.replace("\"components\":[", "\"opening\":{\"style\":\"matcha-silk\"},\"components\":[");
        String border = "{\"creativeOverrides\":{\"border\":\"floral\"}}";
        CreativeTemplateContract.validateOverrides(border, matcha, true);
        assertThatThrownBy(() -> CreativeTemplateContract.validateOverrides(border, VALID, true))
                .isInstanceOfSatisfying(ApiException.class, error -> assertThat(error.getStatus()).isEqualTo(HttpStatus.FORBIDDEN));
        assertThatThrownBy(() -> CreativeTemplateContract.validateOverrides(border, matcha, false))
                .isInstanceOfSatisfying(ApiException.class, error -> assertThat(error.getStatus()).isEqualTo(HttpStatus.FORBIDDEN));
        assertThatThrownBy(() -> CreativeTemplateContract.validateOverrides(border.replace("floral", "arbitrary"), matcha, true))
                .isInstanceOf(ApiException.class);
    }

    @Test
    void validatesMultiStageExperienceFlowAndExtendedOpeningControls() {
        String multiStage = """
                {
                  "schemaVersion":1,
                  "rendererMode":"creative",
                  "theme":{"background":"#f7f3e9","color":"#272b24","accent":"#705822","font":"serif"},
                  "experience":{
                    "activeStage":"opening",
                    "flow":[
                      {"id":"cover","type":"COVER","order":0},
                      {"id":"opening","type":"OPENING_TRANSITION","order":1},
                      {"id":"content","type":"INVITATION_CONTENT","order":2}
                    ]
                  },
                  "opening":{
                    "enabled":true,
                    "style":"ceremonial-gate",
                    "duration":1600,
                    "delay":150,
                    "stagger":80,
                    "easing":"ease-out",
                    "coverExit":"gate-split",
                    "contentEntrance":"rise",
                    "particleEffect":"gold-dust",
                    "reducedMotionFallback":"instant",
                    "audioOnOpen":true,
                    "audioUrl":"/uploads/ceremony-theme.mp3"
                  },
                  "components":[
                    {"id":"cover1","type":"HERO_COVER","stage":"cover","props":{}},
                    {"id":"details1","type":"EVENT_DETAILS","stage":"content","props":{}}
                  ]
                }
                """;
        CreativeTemplateContract.validate(
                CreativeTemplateContract.read(multiStage),
                true,
                (kind, url) -> "audio".equals(kind) && url.startsWith("/uploads/")
        );

        for (String invalid : java.util.List.of(
                multiStage.replace("\"activeStage\":\"opening\"", "\"activeStage\":\"invalid-stage\""),
                multiStage.replace("\"coverExit\":\"gate-split\"", "\"coverExit\":\"teleport\""),
                multiStage.replace("\"stagger\":80", "\"stagger\":5000"),
                multiStage.replace("\"stage\":\"cover\"", "\"stage\":\"opening\"")
        )) {
            assertThatThrownBy(() -> CreativeTemplateContract.validate(
                    CreativeTemplateContract.read(invalid),
                    true,
                    (kind, url) -> true
            )).isInstanceOf(ApiException.class);
        }
    }

    @Test
    void closingSectionCannotBeHiddenOrMarkedHideable() {
        String validClosing = """
                {"schemaVersion":1,"rendererMode":"creative","theme":{},"components":[
                  {"id":"closing","type":"CLOSING","props":{"text":"សូមអរគុណ"}}
                ]}
                """;
        CreativeTemplateContract.validate(CreativeTemplateContract.read(validClosing), true, (kind, url) -> false);

        String hiddenStyle = validClosing.replace("\"props\":", "\"style\":{\"hidden\":true},\"props\":");
        String hostHideable = validClosing.replace("\"props\":", "\"hostCanHide\":true,\"props\":");
        for (String invalid : java.util.List.of(hiddenStyle, hostHideable)) {
            assertThatThrownBy(() -> CreativeTemplateContract.validate(CreativeTemplateContract.read(invalid), true, (kind, url) -> false))
                    .isInstanceOf(ApiException.class);
        }
    }

    @Test
    void registersAngkorSunriseAndKhmerGrandHallAsNativeRenderers() {
        for (String code : java.util.List.of("angkor-sunrise-3d", "khmer-grand-hall-3d")) {
            assertThat(CreativeTemplateContract.hasNativeRenderer(code)).isTrue();
            var doc = CreativeTemplateContract.emptyDocument();
            doc.put("nativeRenderer", code);
            doc.putObject("nativeVisibility")
                    .put("countdown", true)
                    .put("schedule", false)
                    .put("map", true)
                    .put("gallery", true)
                    .put("gift", true)
                    .put("story", true)
                    .put("wishes", false);
            CreativeTemplateContract.validate(doc, true, (kind, url) -> false);

            var published = CreativeTemplateContract.read(CreativeTemplateContract.publicationDocument(doc.toString()));
            assertThat(published.path("nativeRenderer").asText()).isEqualTo(code);
            assertThat(published.path("opening").isMissingNode()).isTrue();
            assertThat(published.path("components")).isEmpty();
            assertThat(published.path("nativeVisibility").path("schedule").asBoolean()).isFalse();
            assertThat(published.path("nativeVisibility").path("wishes").asBoolean()).isFalse();
            assertThat(published.path("nativeVisibility").has("countdown")).isFalse();

            var unknownKey = doc.deepCopy();
            unknownKey.withObject("nativeVisibility").put("closing", false);
            assertThatThrownBy(() -> CreativeTemplateContract.validate(unknownKey, true, (kind, url) -> false))
                    .isInstanceOf(ApiException.class);
        }
    }

    @Test
    void registersNineBuiltInAudioTracksAndEnforcesAssetKindSeparation() {
        var songs = java.util.List.of(
                "/music/rien-chob-all3rgy-chan-sreykhouch.mp3",
                "/music/soriya-all3rgy-jenna-norodom.mp3",
                "/music/2000s-all3rgy-songha-khat-sokhim.mp3",
                "/music/phchoab-nisai-olica-kz.mp3",
                "/music/stay-with-me-thol-sophiti.mp3",
                "/music/koun-kromom-bong-ny-ratana.mp3",
                "/music/kou-krong-chen.mp3",
                "/music/thngai-dael-pouk-yeung-rong-cham-thol-sophiti.mp3",
                "/music/apsara-ler-dei-thol-sophiti.mp3"
        );
        for (String url : songs) {
            assertThat(CreativeTemplateContract.isBuiltInAudio(url)).isTrue();
            assertThat(CreativeTemplateContract.isBuiltInAsset("audio", url)).isTrue();
            assertThat(CreativeTemplateContract.isBuiltInImage(url)).isFalse();
        }

        var validAudioDoc = CreativeTemplateContract.read("""
                {"schemaVersion":1,"rendererMode":"creative","theme":{},
                 "opening":{"enabled":true,"style":"envelope","audioUrl":"/music/soriya-all3rgy-jenna-norodom.mp3","audioOnOpen":true},
                 "components":[
                   {"id":"song1","type":"AUDIO","props":{"asset":"/music/apsara-ler-dei-thol-sophiti.mp3","alt":"Apsara Ler Dei"}}
                 ]}
                """);
        CreativeTemplateContract.validate(validAudioDoc, true, CreativeTemplateContract::isBuiltInAsset);

        var wrongKindDoc = CreativeTemplateContract.read("""
                {"schemaVersion":1,"rendererMode":"creative","theme":{},"components":[
                  {"id":"badImg","type":"CUSTOM_IMAGE","props":{"alt":"Wrong kind","asset":"/music/kou-krong-chen.mp3"}}
                ]}
                """);
        assertThatThrownBy(() -> CreativeTemplateContract.validate(wrongKindDoc, true, CreativeTemplateContract::isBuiltInAsset))
                .isInstanceOf(ApiException.class);
    }
}
