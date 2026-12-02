package com.koupreng.backend.template.application;

import com.koupreng.backend.shared.exception.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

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
}
