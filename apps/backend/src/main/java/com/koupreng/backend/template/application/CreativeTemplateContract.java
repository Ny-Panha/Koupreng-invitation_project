package com.koupreng.backend.template.application;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.fasterxml.jackson.core.type.TypeReference;
import com.koupreng.backend.shared.exception.ApiException;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Map;
import java.util.Set;
import java.util.function.BiPredicate;

public final class CreativeTemplateContract {
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final JsonNode CONTRACT = loadContract();
    private static final int MAX_BYTES = CONTRACT.path("limits").path("bytes").asInt();
    private static final Set<String> RESERVED_KEYS = Set.of("__proto__", "prototype", "constructor");
    private static final String COLOR = "#[0-9a-fA-F]{6}";
    private static final BiPredicate<String, String> IGNORE_ASSET_LOOKUP = (kind, url) -> true;

    private CreativeTemplateContract() { }

    public static Map<String, Object> definition() {
        return wireDocument(CONTRACT);
    }

    public static JsonNode fromWire(Map<String, Object> document) {
        return JSON.valueToTree(document);
    }

    public static Map<String, Object> wireDocument(JsonNode document) {
        return JSON.convertValue(document, new TypeReference<Map<String, Object>>() { });
    }

    static boolean isBuiltInAsset(String kind, String url) {
        if (kind == null || url == null) return false;
        for (JsonNode asset : CONTRACT.path("assets")) {
            String assetKind = asset.path("kind").asText("image");
            if (assetKind.equals(kind) && asset.path("url").asText().equals(url)) return true;
        }
        return false;
    }

    static boolean isBuiltInImage(String url) {
        return isBuiltInAsset("image", url);
    }

    static boolean isBuiltInAudio(String url) {
        return isBuiltInAsset("audio", url);
    }

    static boolean hasNativeRenderer(String code) {
        return code != null && CONTRACT.path("nativeRenderers").has(code);
    }

    private static boolean isDemoImage(String url) {
        for (JsonNode asset : CONTRACT.path("assets")) {
            if (asset.path("demoOnly").asBoolean() && asset.path("url").asText().equals(url)) return true;
        }
        return false;
    }

    public static String publicationDocument(String draft) {
        if (draft == null) return null;
        JsonNode document = read(draft);
        if (!document.has("nativeRenderer")) return draft;
        // Older Studio drafts can contain authored blocks from the conversion
        // renderer. Keep them in the private draft; the native layout never reads them.
        ObjectNode published = emptyDocument();
        published.set("theme", document.path("theme"));
        published.set("nativeRenderer", document.path("nativeRenderer"));
        if (document.has("opening")) published.set("opening", document.path("opening"));
        if (document.has("experience")) published.set("experience", document.path("experience"));
        ObjectNode hidden = JSON.createObjectNode();
        document.path("nativeVisibility").properties().forEach(entry -> {
            if (!"closing".equals(entry.getKey()) && entry.getValue().isBoolean() && !entry.getValue().asBoolean()) {
                hidden.put(entry.getKey(), false);
            }
        });
        if (!hidden.isEmpty()) published.set("nativeVisibility", hidden);
        return published.toString();
    }

    public static ObjectNode emptyDocument() {
        ObjectNode document = JSON.createObjectNode();
        document.put("schemaVersion", CONTRACT.path("schemaVersion").asInt());
        document.put("rendererMode", CONTRACT.path("rendererMode").asText());
        document.putObject("theme").put("background", "#f7f3e9").put("color", "#272b24")
                .put("accent", "#705822").put("font", "serif");
        document.putArray("components");
        return document;
    }

    public static void validate(JsonNode document, boolean publishing, BiPredicate<String, String> assets) {
        keys(document, Set.of("schemaVersion", "rendererMode", "theme", "components", "opening", "host", "navigation", "nativeRenderer", "nativeVisibility", "experience"), "document");
        if (document.toString().getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) invalid("document", "Document is too large");
        if (!document.path("schemaVersion").isIntegralNumber()
                || !document.path("schemaVersion").canConvertToInt()
                || document.path("schemaVersion").asInt() != CONTRACT.path("schemaVersion").asInt()
                || !CONTRACT.path("rendererMode").equals(document.path("rendererMode"))) invalid("document", "Unsupported document version");
        JsonNode theme = document.path("theme");
        keys(theme, Set.of("background", "color", "accent", "font"), "theme");
        theme.properties().forEach(entry -> field(entry.getValue(), type(entry.getKey().equals("font") ? "font" : "color"), "theme." + entry.getKey(), assets));
        if (document.has("navigation")) field(document.path("navigation"), type("boolean"), "navigation", assets);
        if (document.has("experience")) validateExperience(document.path("experience"));
        boolean nativeDesign = document.has("nativeRenderer");
        if (nativeDesign) {
            JsonNode renderer = document.path("nativeRenderer");
            if (!renderer.isTextual() || !hasNativeRenderer(renderer.asText())) invalid("nativeRenderer", "Unknown invitation renderer");
            if (document.has("nativeVisibility")) {
                JsonNode visibility = document.path("nativeVisibility");
                keys(visibility, values(CONTRACT.path("nativeRenderers").path(renderer.asText())), "nativeVisibility");
                visibility.properties().forEach(entry -> {
                    field(entry.getValue(), type("boolean"), "nativeVisibility." + entry.getKey(), assets);
                    if ("closing".equals(entry.getKey()) && entry.getValue().isBoolean() && !entry.getValue().asBoolean()) {
                        invalid("nativeVisibility.closing", "Closing section is required and cannot be disabled");
                    }
                });
            }
        } else if (document.has("nativeVisibility")) {
            invalid("nativeVisibility", "A native invitation renderer is required");
        }
        if (document.has("opening")) {
            JsonNode opening = document.path("opening");
            keys(opening, Set.of(
                    "enabled", "style", "title", "titleKm", "label", "labelKm",
                    "duration", "delay", "stagger", "easing", "coverExit", "contentEntrance",
                    "particleEffect", "reducedMotionFallback", "artwork", "gateArtwork", "audioUrl", "audioOnOpen"
            ), "opening");
            opening.properties().forEach(entry -> {
                String path = "opening." + entry.getKey();
                JsonNode value = entry.getValue();
                switch (entry.getKey()) {
                    case "duration" -> number(value, 0, switch (opening.path("style").asText()) {
                        case "botanical-cinematic" -> 30000;
                        case "matcha-silk" -> 15000;
                        default -> 8000;
                    }, path);
                    case "delay" -> number(value, 0, 4000, path);
                    case "stagger" -> number(value, 0, 1000, path);
                    case "easing" -> option(value, CONTRACT.path("openingEasings"), path);
                    case "coverExit" -> option(value, CONTRACT.path("openingCoverExits"), path);
                    case "contentEntrance" -> option(value, CONTRACT.path("openingContentEntrances"), path);
                    case "particleEffect" -> option(value, CONTRACT.path("openingParticles"), path);
                    case "reducedMotionFallback" -> {
                        if (!value.isTextual() || !Set.of("instant", "fade").contains(value.asText())) invalid(path, "Unknown reduced-motion fallback");
                    }
                    case "style" -> option(value, CONTRACT.path("openingStyles"), path);
                    case "enabled", "audioOnOpen" -> field(value, type("boolean"), path, assets);
                    case "artwork", "gateArtwork" -> field(value, type("image"), path, assets);
                    case "audioUrl" -> field(value, type("audio"), path, assets);
                    default -> field(value, type("text"), path, assets);
                }
            });
        }
        if (document.has("host")) {
            keys(document.path("host"), values(CONTRACT.path("hostPermissions")), "host");
            document.path("host").properties().forEach(entry -> field(entry.getValue(), type("boolean"), "host." + entry.getKey(), assets));
        }
        JsonNode components = document.path("components");
        if (!components.isArray() || publishing && !nativeDesign && components.isEmpty()) invalid("components", "Add at least one component");
        Set<String> ids = new HashSet<>();
        for (JsonNode component : components) validateComponent(component, publishing && !nativeDesign, assets, ids, 1);
    }

    public static void validatePreset(JsonNode component, BiPredicate<String, String> assets) {
        if (component == null || component.toString().getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) invalid("preset", "Invalid preset size");
        validateComponent(component, false, assets, new HashSet<>(), 1);
    }

    private static void validateExperience(JsonNode experience) {
        keys(experience, Set.of("activeStage", "flow"), "experience");
        if (experience.has("activeStage")) {
            option(experience.path("activeStage"), CONTRACT.path("stages"), "experience.activeStage");
        }
        if (experience.has("flow")) {
            JsonNode flow = experience.path("flow");
            if (!flow.isArray() || flow.size() > 3) invalid("experience.flow", "Stage flow must contain at most 3 stages");
            Set<String> ids = new HashSet<>();
            for (JsonNode stage : flow) {
                keys(stage, Set.of("id", "type", "order"), "experience.flow");
                String id = stage.path("id").asText();
                option(stage.path("id"), CONTRACT.path("stages"), "experience.flow.id");
                if (!ids.add(id)) invalid("experience.flow.id", "Duplicate stage identifier");
                if (!stage.path("type").isTextual() || !Set.of("COVER", "OPENING_TRANSITION", "INVITATION_CONTENT").contains(stage.path("type").asText())) {
                    invalid("experience.flow.type", "Unknown stage type");
                }
                number(stage.path("order"), 0, 2, "experience.flow.order");
            }
        }
    }

    private static void validateComponent(JsonNode component, boolean publishing, BiPredicate<String, String> assets, Set<String> ids, int depth) {
        keys(component, Set.of("id", "type", "props", "style", "responsive", "motion", "children", "hostCanHide", "stage"), "component");
        String id = component.path("id").asText();
        if (!component.path("id").isTextual() || !id.matches("[A-Za-z][A-Za-z0-9_-]{0,63}") || RESERVED_KEYS.contains(id)
                || !ids.add(id) || ids.size() > CONTRACT.path("limits").path("components").asInt()
                || depth > CONTRACT.path("limits").path("depth").asInt()) invalid("components", "Component identifiers, count or depth are invalid");
        if (component.has("stage") && (!component.path("stage").isTextual() || !Set.of("cover", "content").contains(component.path("stage").asText()))) {
            invalid(id + ".stage", "Stage must be cover or content");
        }
        JsonNode definition = typeDefinition(component.path("type"), id);
        JsonNode props = component.path("props");
        JsonNode fields = definition.path("fields");
        keys(props, fields::has, id + ".props");
        boolean gallery = "GALLERY".equals(component.path("type").asText());
        props.properties().forEach(entry -> field(entry.getValue(), fields.path(entry.getKey()), id + "." + entry.getKey(), assets, gallery));
        if (publishing) validateRequiredProperties(component.path("type").asText(), props, id);
        String componentType = component.path("type").asText();
        if (component.has("style")) {
            style(component.path("style"), id + ".style", assets);
            if ("CLOSING".equals(componentType) && component.path("style").path("hidden").asBoolean(false)) {
                invalid(id + ".style.hidden", "Closing section is required and cannot be hidden");
            }
        }
        if (component.has("responsive")) {
            keys(component.path("responsive"), values(CONTRACT.path("responsive")), id + ".responsive");
            component.path("responsive").properties().forEach(entry -> {
                style(entry.getValue(), id + "." + entry.getKey(), assets);
                if ("CLOSING".equals(componentType) && entry.getValue().path("hidden").asBoolean(false)) {
                    invalid(id + ".responsive." + entry.getKey() + ".hidden", "Closing section is required and cannot be hidden");
                }
            });
        }
        if (component.has("motion")) {
            JsonNode motion = component.path("motion");
            keys(motion, Set.of("preset", "duration", "delay", "trigger", "easing"), id + ".motion");
            option(motion.path("preset"), CONTRACT.path("motions"), id + ".motion.preset");
            if (motion.has("duration")) number(motion.path("duration"), 100, 3000, id + ".motion.duration");
            if (motion.has("delay")) number(motion.path("delay"), 0, 8000, id + ".motion.delay");
            if (motion.has("trigger") && !Set.of("enter", "scroll", "open").contains(motion.path("trigger").asText())) invalid(id + ".motion.trigger", "Unknown trigger");
            if (motion.has("easing") && !Set.of("ease", "ease-out", "ease-in-out", "linear").contains(motion.path("easing").asText())) invalid(id + ".motion.easing", "Unknown easing");
        }
        if (component.has("hostCanHide")) {
            field(component.path("hostCanHide"), type("boolean"), id + ".hostCanHide", assets);
            if ("CLOSING".equals(componentType) && component.path("hostCanHide").asBoolean(false)) {
                invalid(id + ".hostCanHide", "Closing section is required and cannot be hidden");
            }
        }
        if (component.has("children")) {
            JsonNode children = component.path("children");
            if (!definition.path("children").asBoolean() || !children.isArray()) invalid(id + ".children", "This component cannot contain children");
            for (JsonNode child : children) validateComponent(child, publishing, assets, ids, depth + 1);
        }
    }

    private static JsonNode typeDefinition(JsonNode type, String id) {
        for (JsonNode definition : CONTRACT.path("types")) {
            if (definition.path("id").equals(type)) return definition;
        }
        throw error(id + ".type", "Unknown component type");
    }

    private static void validateRequiredProperties(String type, JsonNode props, String id) {
        if (Set.of("CUSTOM_IMAGE", "VIDEO", "AUDIO").contains(type) && !props.hasNonNull("asset")
                && !props.path("coverPhoto").asBoolean()) invalid(id + ".asset", "Select an asset or bind the cover photo");
        if ("CUSTOM_IMAGE".equals(type) && props.path("alt").asText().isBlank()) invalid(id + ".alt", "Provide alternative text for the image");
        if (Set.of("HEADING", "CUSTOM_TEXT", "CLOSING").contains(type)
                && !props.has("binding") && props.path("text").asText().isBlank() && props.path("textKm").asText().isBlank()) {
            invalid(id + ".text", "Add text or bind an invitation field");
        }
    }

    private static void style(JsonNode style, String path, BiPredicate<String, String> assets) {
        JsonNode styles = CONTRACT.path("styles");
        keys(style, styles::has, path);
        style.properties().forEach(entry -> field(entry.getValue(), styles.path(entry.getKey()), path + "." + entry.getKey(), assets));
    }

    private static void field(JsonNode value, JsonNode rule, String path, BiPredicate<String, String> assets) {
        field(value, rule, path, assets, false);
    }

    private static void field(JsonNode value, JsonNode rule, String path, BiPredicate<String, String> assets, boolean allowDemo) {
        if (rule.isArray()) {
            if (rule.get(0).isNumber()) number(value, rule.get(0).asDouble(), rule.get(1).asDouble(), path);
            else option(value, rule, path);
            return;
        }
        String kind = rule.asText();
        switch (kind) {
            case "boolean" -> { if (!value.isBoolean()) invalid(path, "Expected a boolean"); }
            case "text", "longText" -> {
                if (!value.isTextual() || value.asText().length() > ("text".equals(kind) ? 240 : 2400)) invalid(path, "Text exceeds the allowed length");
            }
            case "color" -> { if (!value.isTextual() || !value.asText().matches(COLOR)) invalid(path, "Expected a six-digit hex color"); }
            case "font" -> option(value, CONTRACT.path("fonts"), path);
            case "binding" -> option(value, CONTRACT.path("bindings"), path);
            case "image", "video", "audio" -> {
                if (!value.isTextual() || value.asText().length() > 1000 || !assets.test(kind, value.asText())) invalid(path, "Choose an available asset from the library");
                if (!allowDemo && "image".equals(kind) && isDemoImage(value.asText())) invalid(path, "This photograph is available in demonstration galleries");
            }
            default -> invalid(path, "Unsupported property");
        }
    }

    public static void validateOverrides(String contentJson, String documentJson, boolean premium) {
        if (contentJson == null || contentJson.isBlank()) return;
        JsonNode overrides = read(contentJson).path("creativeOverrides");
        if (overrides.isMissingNode() || overrides.isNull()) return;
        keys(overrides, Set.of("accent", "font", "motion", "hidden", "border"), "creativeOverrides");
        JsonNode document = read(documentJson);
        Iterator<String> names = overrides.fieldNames();
        while (names.hasNext()) {
            String name = names.next();
            String permission = "hidden".equals(name) ? "visibility" : "border".equals(name) ? "accent" : name;
            boolean matchaBorder = !"border".equals(name) || "matcha-silk".equals(document.path("opening").path("style").asText());
            if (!premium || !matchaBorder || !document.path("host").path(permission).asBoolean()) {
                throw new ApiException(HttpStatus.FORBIDDEN, "CREATIVE_OVERRIDE_FORBIDDEN", "This template does not allow the requested customization");
            }
            JsonNode value = overrides.path(name);
            switch (name) {
                case "accent" -> field(value, type("color"), "creativeOverrides.accent", IGNORE_ASSET_LOOKUP);
                case "font" -> field(value, type("font"), "creativeOverrides.font", IGNORE_ASSET_LOOKUP);
                case "motion" -> field(value, type("boolean"), "creativeOverrides.motion", IGNORE_ASSET_LOOKUP);
                case "border" -> {
                    if (!value.isTextual() || !Set.of("sbai", "floral", "minimal").contains(value.asText()))
                        invalid("creativeOverrides.border", "Invalid Matcha border treatment");
                }
                case "hidden" -> {
                    Set<String> allowed = new HashSet<>();
                    collectHideable(document.path("components"), allowed);
                    if (!value.isArray() || value.size() > allowed.size()) invalid("creativeOverrides.hidden", "Invalid component visibility");
                    for (JsonNode id : value) {
                        if (!id.isTextual() || !allowed.remove(id.asText())) invalid("creativeOverrides.hidden", "Invalid component visibility");
                    }
                }
                default -> throw error("creativeOverrides", "Unknown customization");
            }
        }
    }

    private static void collectHideable(JsonNode components, Set<String> allowed) {
        for (JsonNode component : components) {
            if (!"CLOSING".equals(component.path("type").asText()) && component.path("hostCanHide").asBoolean()) {
                allowed.add(component.path("id").asText());
            }
            collectHideable(component.path("children"), allowed);
        }
    }

    public static JsonNode read(String json) {
        try {
            return JSON.readTree(json);
        } catch (IOException exception) {
            throw error("document", "Invalid JSON");
        }
    }

    private static JsonNode loadContract() {
        try (var input = new ClassPathResource("creative/contract-v1.json").getInputStream()) {
            return JSON.readTree(input);
        } catch (IOException exception) {
            throw new IllegalStateException("The Creative Studio component contract is unavailable", exception);
        }
    }

    private static JsonNode type(String name) {
        return JSON.getNodeFactory().textNode(name);
    }

    private static Set<String> values(JsonNode options) {
        Set<String> result = new HashSet<>();
        options.forEach(value -> result.add(value.asText()));
        return result;
    }

    private static void option(JsonNode value, JsonNode options, String path) {
        if (!value.isTextual() || !values(options).contains(value.asText())) invalid(path, "Unknown option");
    }

    private static void number(JsonNode value, double minimum, double maximum, String path) {
        if (!value.isNumber() || !Double.isFinite(value.asDouble()) || value.asDouble() < minimum || value.asDouble() > maximum) {
            invalid(path, "Number is outside the allowed range");
        }
    }

    private static void keys(JsonNode node, Set<String> allowed, String path) {
        keys(node, allowed::contains, path);
    }

    private static void keys(JsonNode node, java.util.function.Predicate<String> allowed, String path) {
        if (node == null || !node.isObject()) invalid(path, "Expected an object");
        node.fieldNames().forEachRemaining(key -> {
            if (!allowed.test(key)) invalid(path, "Unexpected property");
        });
    }

    private static void invalid(String path, String message) {
        throw error(path, message);
    }

    private static ApiException error(String path, String message) {
        return new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "CREATIVE_DOCUMENT_INVALID", message, Map.of("path", path));
    }
}
