package com.koupreng.backend.template.application;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.koupreng.backend.template.domain.InvitationTemplate;
import com.koupreng.backend.template.infrastructure.persistence.InvitationTemplateRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Safely converts legacy InvitationTemplate rows into valid V1 Creative Studio drafts
 * without touching creativeActiveVersion, legacy description config, or user invitation snapshots.
 */
@Service
@RequiredArgsConstructor
public class LegacyTemplateMigrationService {

    private static final ObjectMapper JSON = new ObjectMapper();
    private static final Pattern HEX_COLOR = Pattern.compile("^#[0-9a-fA-F]{6}$");
    private static final Set<String> ALLOWED_FONTS = Set.of(
            "serif", "sans", "khmer", "noto-serif-khmer", "hanuman", "moul", "moulpali",
            "koulen", "bayon", "fasthand", "metal", "preahvihear", "battambang", "siemreap",
            "content", "noto-sans-khmer", "kantumruy-pro", "times-new-roman", "cormorant-garamond",
            "eb-garamond", "playfair-display", "cinzel", "crimson-text", "libre-baskerville",
            "noto-serif", "great-vibes", "alex-brush", "inter", "source-sans-3", "noto-sans"
    );

    private final InvitationTemplateRepository templates;

    @Transactional
    public boolean ensureCreativeDraft(InvitationTemplate template) {
        if (template == null || template.isCreative() && !needsNativeRenderer(template)) {
            return false;
        }
        InvitationTemplate locked = templates.findForUpdate(template.getId()).orElse(template);
        if (locked.isCreative() && !needsNativeRenderer(locked)) {
            syncInMemory(template, locked);
            return false;
        }
        ObjectNode doc = locked.isCreative() && !needsNativeRenderer(locked)
                ? (ObjectNode) CreativeTemplateContract.read(locked.getCreativeDraftJson())
                : buildCreativeDocument(locked);
        if (CreativeTemplateContract.hasNativeRenderer(locked.getCode())) {
            doc.put("nativeRenderer", locked.getCode());
        }
        CreativeTemplateContract.validate(doc, true, (kind, url) -> true);

        locked.setCreativeDraftJson(doc.toString());
        if (locked.getCreativeDraftName() == null || locked.getCreativeDraftName().isBlank()) {
            locked.setCreativeDraftName(locked.getName() != null ? locked.getName().strip() : locked.getCode());
        }
        locked.setCreativeDraftRevision(Math.max(1L, locked.getCreativeDraftRevision() + 1L));
        templates.saveAndFlush(locked);
        syncInMemory(template, locked);
        return true;
    }

    @Transactional
    public int migrateAllLegacyTemplates() {
        int migrated = 0;
        for (InvitationTemplate template : templates.findAllByOrderByCreatedAtDesc()) {
            if (ensureCreativeDraft(template)) {
                migrated++;
            }
        }
        return migrated;
    }

    private static boolean needsNativeRenderer(InvitationTemplate template) {
        if (!CreativeTemplateContract.hasNativeRenderer(template.getCode())
                || template.getCreativeActiveVersion() != null) {
            return false;
        }
        JsonNode existing = CreativeTemplateContract.read(template.getCreativeDraftJson());
        return !template.getCode().equals(existing.path("nativeRenderer").asText());
    }

    public ObjectNode buildCreativeDocument(InvitationTemplate template) {
        JsonNode legacyConfig = parseLegacyConfig(template.getDescription());
        String code = lower(template.getCode());

        String background = resolveHex(
                textOf(legacyConfig, "backgroundColor", "background"),
                template.getBackgroundColor(),
                code.contains("botanical") || code.contains("night") ? "#141D18" : "#F7F3E9"
        );
        String accent = resolveHex(
                textOf(legacyConfig, "primaryColor", "accentColor", "accent"),
                template.getPrimaryColor(),
                "#826338"
        );
        String text = resolveHex(
                textOf(legacyConfig, "secondaryColor", "textColor", "color"),
                template.getSecondaryColor(),
                isDarkHex(background) ? "#F4F1EA" : "#242720"
        );
        // Guarantee readable contrast between text and background on migrated drafts
        if (isDarkHex(background) == isDarkHex(text)) {
            text = isDarkHex(background) ? "#F4F1EA" : "#242720";
        }
        String font = resolveFont(textOf(legacyConfig, "fontKhmer", "font", "fontLatin"), code);

        ObjectNode document = JSON.createObjectNode();
        document.put("schemaVersion", 1);
        document.put("rendererMode", "creative");
        document.put("navigation", true);

        ObjectNode theme = document.putObject("theme");
        theme.put("background", background);
        theme.put("color", text);
        theme.put("accent", accent);
        theme.put("font", font);

        if (CreativeTemplateContract.hasNativeRenderer(code)) {
            document.put("nativeRenderer", code);
            document.putArray("components");
            return document;
        }

        String openingStyle = resolveOpeningStyle(textOf(legacyConfig, "openingStyle"), code);
        String coverAsset = resolveBuiltInCover(code, openingStyle);

        ObjectNode opening = document.putObject("opening");
        opening.put("enabled", true);
        opening.put("style", openingStyle);
        opening.put("title", template.getName() != null && !template.getName().isBlank() ? template.getName() : "Wedding Invitation");
        opening.put("label", "Open Invitation");
        opening.put("labelKm", "បើកធៀបការ");
        opening.put("duration", 1800);
        opening.put("artwork", coverAsset);

        ObjectNode host = document.putObject("host");
        boolean premium = template.isPremium();
        host.put("accent", premium);
        host.put("font", premium);
        host.put("motion", premium);
        host.put("visibility", premium);

        ArrayNode components = document.putArray("components");
        int seq = 1;

        boolean useOrnateCover = code.contains("khmer") || code.contains("royal")
                || code.contains("floral") || code.contains("gold") || code.contains("lotus");
        ObjectNode cover = components.addObject();
        cover.put("id", "cmp_" + (seq++));
        cover.put("type", useOrnateCover ? "ORNATE_COVER" : "HERO_COVER");
        ObjectNode coverProps = cover.putObject("props");
        coverProps.put("coverPhoto", true);
        coverProps.put("asset", coverAsset);
        coverProps.put("alt", template.getName() != null ? template.getName() : "Ceremonial cover");
        coverProps.put("text", textOf(legacyConfig, "heroSubtitle") != null
                ? textOf(legacyConfig, "heroSubtitle")
                : "Together with our families");
        coverProps.put("textKm", "សិរីមង្គលអាពាហ៍ពិពាហ៍");
        if (useOrnateCover) {
            coverProps.put("frame", "/creative-assets/gold-frame.webp");
            coverProps.put("florals", "/creative-assets/garden-sprig.webp");
        }
        addMotion(cover, "reveal", 700, 0);

        ObjectNode lockup = components.addObject();
        lockup.put("id", "cmp_" + (seq++));
        lockup.put("type", useOrnateCover ? "MONOGRAM" : "TITLE_LOCKUP");
        ObjectNode lockupProps = lockup.putObject("props");
        lockupProps.put("text", template.getName() != null ? template.getName() : "Koupreng Wedding");
        lockupProps.put("caption", "Joyfully invite you to celebrate with us");
        lockupProps.put("captionKm", "សូមគោរពអញ្ជើញភ្ញៀវកិត្តិយសចូលរួមក្នុងពិធីមង្គលការរបស់យើងខ្ញុំ");
        addMotion(lockup, "fade", 600, 120);

        List<String> sections = resolveSectionTypes(legacyConfig, premium);
        int delay = 180;
        for (String sectionType : sections) {
            ObjectNode cmp = components.addObject();
            cmp.put("id", "cmp_" + (seq++));
            cmp.put("type", sectionType);
            ObjectNode props = cmp.putObject("props");
            switch (sectionType) {
                case "STORY" -> {
                    props.put("text", "Our Story");
                    props.put("textKm", "រឿងរ៉ាវស្នេហា");
                }
                case "FAMILY" -> {
                    props.put("text", "With the blessing of both families");
                    props.put("textKm", "ដោយមានការអនុញ្ញាតពីមាតាបិតាទាំងសងខាង");
                }
                case "EVENT_DETAILS" -> {
                    props.put("text", "Ceremony & Reception");
                    props.put("textKm", "កម្មវិធីសិរីមង្គល");
                }
                case "SCHEDULE" -> {
                    props.put("text", "Order of Events");
                    props.put("textKm", "របៀបវារៈកម្មវិធី");
                }
                case "GALLERY" -> {
                    props.put("text", "Pre-Wedding Moments");
                    props.put("textKm", "កម្រងរូបភាព");
                    props.put("asset", "/creative-assets/essential-cover.webp");
                    props.put("assetTwo", "/creative-assets/royal-cover.webp");
                }
                case "MAP" -> {
                    props.put("text", "Venue & Directions");
                    props.put("textKm", "ទីតាំងកម្មវិធី");
                    props.put("embed", true);
                }
                case "BANK_QR" -> {
                    props.put("text", "Blessings & Digital Gift");
                    props.put("textKm", "ចំណងដៃតាមឌីជីថល");
                }
                case "CLOSING" -> {
                    String blessing = textOf(legacyConfig, "blessingMessage", "closingNote");
                    props.put("text", blessing != null ? blessing : "Your presence is the greatest gift we could ask for.");
                    props.put("textKm", "វត្តមានដ៏ខ្ពង់ខ្ពស់របស់លោកអ្នក គឺជាកិត្តិយសដ៏ធំធេងសម្រាប់យើងខ្ញុំ។");
                }
                default -> {
                    // RSVP, WISHES, COUNTDOWN, DRESS_CODE have empty required fields
                }
            }
            addMotion(cmp, "rise", 550, Math.min(delay, 1200));
            delay += 80;
        }

        return document;
    }

    private static List<String> resolveSectionTypes(JsonNode legacyConfig, boolean premium) {
        LinkedHashSet<String> resolved = new LinkedHashSet<>();
        JsonNode sectionList = null;
        if (legacyConfig != null) {
            sectionList = legacyConfig.has("enabledSections")
                    ? legacyConfig.get("enabledSections") : legacyConfig.get("sections");
        }

        if (sectionList != null && sectionList.isArray()) {
            for (JsonNode entry : sectionList) {
                String token = lower(entry.isTextual() ? entry.asText() : entry.path("id").asText(entry.path("type").asText("")));
                if (token.isEmpty()) continue;
                if (token.contains("story")) resolved.add("STORY");
                else if (token.contains("family") || token.contains("parent")) resolved.add("FAMILY");
                else if (token.contains("event") || token.contains("detail") || token.contains("ceremony")) resolved.add("EVENT_DETAILS");
                else if (token.contains("schedule") || token.contains("agenda")) resolved.add("SCHEDULE");
                else if (token.contains("countdown")) resolved.add("COUNTDOWN");
                else if (token.contains("gallery") || token.contains("photo")) resolved.add("GALLERY");
                else if (token.contains("dress")) resolved.add("DRESS_CODE");
                else if (token.contains("map") || token.contains("venue") || token.contains("location")) resolved.add("MAP");
                else if (token.contains("bank") || token.contains("qr") || token.contains("gift")) resolved.add("BANK_QR");
                else if (token.contains("rsvp")) resolved.add("RSVP");
                else if (token.contains("wish") || token.contains("guestbook")) resolved.add("WISHES");
            }
        }

        if (resolved.isEmpty()) {
            resolved.add("EVENT_DETAILS");
            resolved.add("SCHEDULE");
            resolved.add("COUNTDOWN");
            resolved.add("GALLERY");
            resolved.add("MAP");
            if (premium) {
                resolved.add("BANK_QR");
            }
            resolved.add("RSVP");
            resolved.add("WISHES");
        }
        resolved.add("CLOSING");
        return new ArrayList<>(resolved);
    }

    private static void addMotion(ObjectNode component, String preset, int duration, int delay) {
        ObjectNode motion = component.putObject("motion");
        motion.put("preset", preset);
        motion.put("duration", duration);
        motion.put("delay", delay);
        motion.put("trigger", "scroll");
        motion.put("easing", "ease-out");
    }

    private static JsonNode parseLegacyConfig(String description) {
        if (description == null) return null;
        String trimmed = description.trim();
        if (!trimmed.startsWith("{")) return null;
        try {
            return JSON.readTree(trimmed);
        } catch (Exception ignored) {
            return null;
        }
    }

    private static String textOf(JsonNode node, String... keys) {
        if (node == null || !node.isObject()) return null;
        for (String key : keys) {
            JsonNode child = node.path(key);
            if (child.isTextual()) {
                String value = child.asText().trim();
                if (!value.isEmpty()) return value;
            }
        }
        return null;
    }

    private static String resolveHex(String primary, String secondary, String fallback) {
        for (String candidate : new String[]{primary, secondary, fallback}) {
            if (candidate != null && HEX_COLOR.matcher(candidate.trim()).matches()) {
                return candidate.trim().toLowerCase(Locale.ROOT);
            }
        }
        return "#242720";
    }

    private static boolean isDarkHex(String hex) {
        int r = Integer.parseInt(hex.substring(1, 3), 16);
        int g = Integer.parseInt(hex.substring(3, 5), 16);
        int b = Integer.parseInt(hex.substring(5, 7), 16);
        double luma = (0.299 * r) + (0.587 * g) + (0.114 * b);
        return luma < 128.0;
    }

    private static String resolveFont(String rawFont, String code) {
        if (rawFont != null) {
            String normalized = rawFont.trim().toLowerCase(Locale.ROOT)
                    .replace(' ', '-')
                    .replace('_', '-');
            if (ALLOWED_FONTS.contains(normalized)) return normalized;
            if (normalized.contains("moul")) return "moul";
            if (normalized.contains("kantumruy")) return "kantumruy-pro";
            if (normalized.contains("battambang")) return "battambang";
            if (normalized.contains("cormorant")) return "cormorant-garamond";
            if (normalized.contains("playfair")) return "playfair-display";
            if (normalized.contains("cinzel")) return "cinzel";
            if (normalized.contains("khmer")) return "noto-serif-khmer";
        }
        if (code.contains("khmer") || code.contains("lotus")) return "noto-serif-khmer";
        if (code.contains("royal")) return "cormorant-garamond";
        return "serif";
    }

    private static String resolveOpeningStyle(String rawStyle, String code) {
        String candidate = lower(rawStyle);
        if (candidate.contains("gate") || candidate.contains("celestial") || code.contains("celestial")) {
            return "ceremonial-gate";
        }
        if (candidate.contains("botanical") || candidate.contains("garden") || candidate.contains("floral")
                || code.contains("botanical") || code.contains("garden") || code.contains("floral")) {
            return "botanical-cinematic";
        }
        return "envelope";
    }

    private static String resolveBuiltInCover(String code, String openingStyle) {
        if ("ceremonial-gate".equals(openingStyle) || code.contains("royal") || code.contains("khmer")) {
            return "/creative-assets/royal-cover.webp";
        }
        if ("botanical-cinematic".equals(openingStyle) || code.contains("silk") || code.contains("demo")) {
            return "/creative-assets/editorial-cover.webp";
        }
        return "/creative-assets/essential-cover.webp";
    }

    private static String lower(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }

    private static void syncInMemory(InvitationTemplate target, InvitationTemplate source) {
        target.setCreativeDraftJson(source.getCreativeDraftJson());
        target.setCreativeDraftName(source.getCreativeDraftName());
        target.setCreativeDraftRevision(source.getCreativeDraftRevision());
    }
}
