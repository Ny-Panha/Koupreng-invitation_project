package com.koupreng.backend.user.domain;

import java.util.ArrayList;
import java.util.List;

/**
 * Canonical phone number normalizer defaulting Cambodia local numbers (0xx / 855xx) to +855
 * while supporting valid E.164 international numbers and legacy lookup candidates.
 */
public final class PhoneNormalizer {

    private PhoneNormalizer() {
    }

    public static String normalize(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String stripped = raw.trim().replaceAll("[\\s\\-().]", "");
        if (stripped.startsWith("00") && stripped.length() > 2) {
            stripped = "+" + stripped.substring(2);
        }
        if (stripped.startsWith("+")) {
            String digits = stripped.substring(1);
            if (!digits.matches("\\d{8,15}")) {
                return null;
            }
            if (digits.startsWith("8550") && digits.length() >= 12) {
                return "+855" + digits.substring(4);
            }
            return "+" + digits;
        }
        if (!stripped.matches("\\d{8,15}")) {
            return null;
        }
        if (stripped.startsWith("855")) {
            String local = stripped.substring(3);
            if (local.startsWith("0")) {
                local = local.substring(1);
            }
            return local.length() >= 7 && local.length() <= 10 ? "+855" + local : null;
        }
        if (stripped.startsWith("0") && stripped.length() >= 9 && stripped.length() <= 10) {
            return "+855" + stripped.substring(1);
        }
        return "+" + stripped;
    }

    /** Returns normalized E.164 value followed by legacy local candidate formats for lookup. */
    public static List<String> lookupCandidates(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        List<String> candidates = new ArrayList<>(3);
        String canonical = normalize(raw);
        if (canonical != null) {
            candidates.add(canonical);
            if (canonical.startsWith("+855")) {
                candidates.add("0" + canonical.substring(4));
            }
        }
        String compact = raw.replaceAll("\\s+", "");
        if (!compact.isBlank() && !candidates.contains(compact)) {
            candidates.add(compact);
        }
        return candidates;
    }
}
