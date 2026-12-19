package com.koupreng.backend.welcome.application;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

/**
 * Khmer Unicode-aware search normalization and ranking utility.
 * Preserves Khmer vowel signs, coeng subscripts, and diacritics while normalizing
 * zero-width separators, Unicode NFC form, whitespace, and Latin case.
 */
final class KhmerSearchNormalizer {

    private static final String ZERO_WIDTH_REGEX = "[\\u200B\\u200C\\u200D\\uFEFF\\u00AD]";

    private KhmerSearchNormalizer() {
    }

    static String normalize(String input) {
        if (input == null) {
            return "";
        }
        String nfc = Normalizer.normalize(input, Normalizer.Form.NFC);
        String withoutZw = nfc.replaceAll(ZERO_WIDTH_REGEX, "");
        String collapsed = withoutZw.strip().replaceAll("\\s+", " ");
        return collapsed.toLowerCase(Locale.ROOT);
    }

    static String compactKey(String normalized) {
        if (normalized == null || normalized.isEmpty()) {
            return "";
        }
        return normalized.replace(" ", "");
    }

    static int meaningfulLength(String normalized) {
        String compact = compactKey(normalized);
        return compact.codePointCount(0, compact.length());
    }

    static List<String> tokens(String rawInput) {
        if (rawInput == null || rawInput.isBlank()) {
            return List.of();
        }
        String nfc = Normalizer.normalize(rawInput, Normalizer.Form.NFC);
        // Split on whitespace AND Khmer zero-width word separators before stripping them
        String[] parts = nfc.split("[\\s\\u200B\\u200C\\u200D]+");
        List<String> out = new ArrayList<>(parts.length);
        for (String part : parts) {
            String cleaned = normalize(part);
            if (!cleaned.isEmpty()) {
                out.add(cleaned);
            }
        }
        return out;
    }

    /**
     * Returns match tier:
     * 0 = exact full-name or compact match
     * 1 = token prefix match (e.g. "រ៉ា" matches "សុខ រ៉ាណា")
     * 2 = full-name or compact prefix match
     * 3 = substring match
     * -1 = no match
     */
    static int rank(String rawGuestName, String normalizedQuery, String compactQuery) {
        if (normalizedQuery == null || normalizedQuery.isEmpty() || compactQuery == null || compactQuery.isEmpty()) {
            return -1;
        }
        String normalizedName = normalize(Objects.toString(rawGuestName, ""));
        if (normalizedName.isEmpty()) {
            return -1;
        }
        String compactName = compactKey(normalizedName);

        if (normalizedName.equals(normalizedQuery) || compactName.equals(compactQuery)) {
            return 0;
        }

        for (String token : tokens(rawGuestName)) {
            if (token.startsWith(normalizedQuery) || token.startsWith(compactQuery)) {
                return 1;
            }
        }

        if (normalizedName.startsWith(normalizedQuery) || compactName.startsWith(compactQuery)) {
            return 2;
        }

        if (normalizedName.contains(normalizedQuery) || compactName.contains(compactQuery)) {
            return 3;
        }

        return -1;
    }
}
