package com.koupreng.backend.welcome.application;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.koupreng.backend.guest.domain.Guest;
import com.koupreng.backend.guest.infrastructure.persistence.GuestRepository;
import com.koupreng.backend.invitation.application.EventAccessPolicy.Permission;
import com.koupreng.backend.invitation.application.InvitationService;
import com.koupreng.backend.invitation.application.QrCodeService;
import com.koupreng.backend.invitation.domain.UserInvitation;
import com.koupreng.backend.media.domain.MediaFile;
import com.koupreng.backend.media.domain.MediaType;
import com.koupreng.backend.media.infrastructure.persistence.MediaFileRepository;
import com.koupreng.backend.rsvp.application.RsvpService;
import com.koupreng.backend.seating.api.dto.SeatingLayoutRequest;
import com.koupreng.backend.seating.domain.EventTable;
import com.koupreng.backend.seating.domain.GuestSeatAssignment;
import com.koupreng.backend.seating.infrastructure.persistence.EventTableRepository;
import com.koupreng.backend.seating.infrastructure.persistence.GuestSeatAssignmentRepository;
import com.koupreng.backend.seating.infrastructure.persistence.SeatingLayoutRepository;
import com.koupreng.backend.shared.config.AppProperties;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.shared.security.RateLimitService;
import com.koupreng.backend.welcome.api.dto.*;
import com.koupreng.backend.welcome.domain.EventWelcomeQr;
import com.koupreng.backend.welcome.domain.SeatLookupMode;
import com.koupreng.backend.welcome.infrastructure.persistence.EventWelcomeQrRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.text.Normalizer;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
public class WelcomeHubService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int MAX_SAME_NAME_GUESTS = 50;
    private static final int MAX_NAME_SEARCH_SUGGESTIONS = 8;

    private final EventWelcomeQrRepository welcomeQrRepository;
    private final InvitationService invitationService;
    private final QrCodeService qrCodeService;
    private final GuestRepository guestRepository;
    private final EventTableRepository tableRepository;
    private final GuestSeatAssignmentRepository seatAssignmentRepository;
    private final SeatingLayoutRepository seatingLayoutRepository;
    private final MediaFileRepository mediaFileRepository;
    private final AppProperties appProperties;
    private final RateLimitService rateLimitService;
    private final EntityManager entityManager;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.koupreng.backend.memory.infrastructure.persistence.EventMemoryRepository memoryRepository;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private RsvpService rsvpService;

    public WelcomeHubService(
            EventWelcomeQrRepository welcomeQrRepository,
            InvitationService invitationService,
            QrCodeService qrCodeService,
            GuestRepository guestRepository,
            EventTableRepository tableRepository,
            GuestSeatAssignmentRepository seatAssignmentRepository,
            SeatingLayoutRepository seatingLayoutRepository,
            MediaFileRepository mediaFileRepository,
            AppProperties appProperties,
            RateLimitService rateLimitService,
            EntityManager entityManager
    ) {
        this.welcomeQrRepository = welcomeQrRepository;
        this.invitationService = invitationService;
        this.qrCodeService = qrCodeService;
        this.guestRepository = guestRepository;
        this.tableRepository = tableRepository;
        this.seatAssignmentRepository = seatAssignmentRepository;
        this.seatingLayoutRepository = seatingLayoutRepository;
        this.mediaFileRepository = mediaFileRepository;
        this.appProperties = appProperties;
        this.rateLimitService = rateLimitService;
        this.entityManager = entityManager;
    }

    @Transactional
    public WelcomeQrResponse getOrCreateWelcomeQr(Authentication auth, Long invitationId) {
        UserInvitation event = invitationService.requireEventPermission(auth, invitationId, Permission.MANAGE_INVITATION);
        EventWelcomeQr config = getOrCreateConfig(event);
        return toOwnerResponse(event, config);
    }

    @Transactional
    public WelcomeQrResponse regenerateWelcomeQr(Authentication auth, Long invitationId) {
        UserInvitation event = invitationService.requireEventPermission(auth, invitationId, Permission.MANAGE_INVITATION);
        EventWelcomeQr config = getOrCreateConfig(event);
        config.setWelcomeToken(generateUniqueToken());
        config.setRotatedAt(Instant.now());
        config.setRevokedAt(null);
        return toOwnerResponse(event, welcomeQrRepository.saveAndFlush(config));
    }

    @Transactional
    public WelcomeQrResponse updateSettings(Authentication auth, Long invitationId, WelcomeQrSettingsRequest request) {
        UserInvitation event = invitationService.requireEventPermission(auth, invitationId, Permission.MANAGE_INVITATION);
        EventWelcomeQr config = getOrCreateConfig(event);
        if (request != null) {
            if (request.seatLookupMode() != null) {
                config.setSeatLookupMode(request.seatLookupMode());
            }
            if (request.memoriesEnabled() != null) {
                config.setMemoriesEnabled(request.memoriesEnabled());
            }
            if (request.guestUploadsEnabled() != null) {
                config.setGuestUploadsEnabled(request.guestUploadsEnabled());
            }
            if (request.autoApprovePhotographer() != null) {
                config.setAutoApprovePhotographer(request.autoApprovePhotographer());
            }
            if (request.active() != null) {
                config.setRevokedAt(request.active() ? null : Instant.now());
            }
        }
        return toOwnerResponse(event, welcomeQrRepository.saveAndFlush(config));
    }

    @Transactional(readOnly = true)
    public EventWelcomeQr requireActiveWelcomeAccess(String slug, String welcomeToken) {
        if (welcomeToken == null || welcomeToken.isBlank()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Event Welcome QR token is required");
        }
        UserInvitation event = invitationService.requirePublishedEventBySlug(slug);
        EventWelcomeQr config = welcomeQrRepository.findById(event.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Event Welcome QR is not active"));
        if (config.getRevokedAt() != null || !constantTimeEquals(config.getWelcomeToken(), welcomeToken.trim())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Invalid or revoked Event Welcome QR");
        }
        return config;
    }

    @Transactional(readOnly = true)
    public PublicWelcomeHubResponse publicHub(String slug, String welcomeToken, String clientIp) {
        rateLimitService.check("welcome-hub:" + slug + ":" + safeIp(clientIp), 60, Duration.ofMinutes(1));
        EventWelcomeQr config = requireActiveWelcomeAccess(slug, welcomeToken);
        UserInvitation event = config.getInvitation();
        String portraitUrl = mediaFileRepository.findAllByInvitationIdAndMediaType(event.getId(), MediaType.COVER_IMAGE)
                .stream()
                .map(MediaFile::getFileUrl)
                .filter(url -> url != null && !url.isBlank())
                .findFirst()
                .orElse(null);
        long approvedMemories = memoryRepository == null
                ? 0L
                : memoryRepository.countByInvitationIdAndModerationStatus(
                        event.getId(),
                        com.koupreng.backend.memory.domain.MemoryModerationStatus.APPROVED
                );
        SeatLookupMode mode = resolveMode(config);
        return new PublicWelcomeHubResponse(
                event.getSlug(),
                event.getTitle(),
                event.getEventType() == null ? "WEDDING" : event.getEventType().name(),
                event.getHostName(),
                event.getPartnerName(),
                event.getGroomName(),
                event.getBrideName(),
                event.getEventDate(),
                event.getEventTime(),
                event.getVenueName(),
                event.getVenueAddress(),
                event.getGoogleMapUrl(),
                event.getLanguageMode(),
                portraitUrl,
                publicHubContent(event),
                mode.name(),
                config.isMemoriesEnabled(),
                config.isGuestUploadsEnabled(),
                config.isMemoriesEnabled() ? approvedMemories : 0L
        );
    }

    @Transactional(readOnly = true)
    public List<PublicWishResponse> publicWishes(String slug, String welcomeToken, String clientIp) {
        rateLimitService.check("welcome-wishes-list:" + slug + ":" + safeIp(clientIp), 60, Duration.ofMinutes(1));
        EventWelcomeQr config = requireActiveWelcomeAccess(slug, welcomeToken);
        if (rsvpService == null) {
            return List.of();
        }
        return rsvpService.listApprovedWishesForEvent(config.getInvitation()).stream()
                .map(w -> new PublicWishResponse(w.getGuestName(), w.getMessage(), w.getRespondedAt()))
                .toList();
    }

    @Transactional
    public PublicWishResponse submitPublicWish(String slug, PublicWelcomeWishRequest request, String clientIp) {
        rateLimitService.check("welcome-wishes-submit:" + slug + ":" + safeIp(clientIp), 12, Duration.ofMinutes(5));
        EventWelcomeQr config = requireActiveWelcomeAccess(slug, request.welcomeToken());
        if (rsvpService == null) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Wishes service unavailable");
        }
        var saved = rsvpService.submitWelcomeWish(config.getInvitation(), request.guestName(), request.message());
        return new PublicWishResponse(saved.getGuestName(), saved.getMessage(), saved.getRespondedAt());
    }

    private String publicHubContent(UserInvitation event) {
        ObjectNode result = objectMapper.createObjectNode();
        JsonNode content;
        try {
            content = objectMapper.readTree(invitationService.sanitizePublicContent(event));
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            return result.toString();
        }
        JsonNode columnSections = parseSectionsNode(event.getEnabledSections());
        copyFields(content, result, "eventTimezone", "showSchedule", "templateCode",
                "fontKhmer", "fontLatin", "primaryColor", "secondaryColor", "backgroundColor",
                "rsvpDeadline", "thankYouTitle", "thankYouTitleEn", "thankYouText", "thankYouTextEn");
        if (content.path("design").isObject()) {
            copyFields(content.path("design"), result.putObject("design"),
                    "presetId", "theme", "primaryColor", "secondaryColor", "backgroundColor", "fontKhmer", "fontLatin", "brandMark");
        }
        if (content.path("contact").isObject()) {
            ObjectNode safeContact = result.putObject("contact");
            copyFields(content.path("contact"), safeContact, "telegram", "tiktok", "facebook", "instagram");
        }
        if (content.path("rsvpConfig").isObject()) {
            copyFields(content.path("rsvpConfig"), result.putObject("rsvpConfig"),
                    "maxGuests", "heading", "headingEn", "description", "descriptionEn", "showMaybe", "showGuests", "showMealPreference");
        }
        boolean scheduleDisabledInContent = content.path("enabledSections").path("schedule").isBoolean()
                && !content.path("enabledSections").path("schedule").asBoolean();
        boolean scheduleDisabledInColumn = columnSections != null && columnSections.path("schedule").isBoolean()
                && !columnSections.path("schedule").asBoolean();
        if (scheduleDisabledInContent || scheduleDisabledInColumn) {
            result.put("showSchedule", false);
        }
        if (result.path("showSchedule").asBoolean(true)) {
            if (content.path("schedule").isArray()) {
                var schedule = result.putArray("schedule");
                content.path("schedule").forEach(row -> schedule.add(publicAgendaItem(row)));
            }
            if (content.path("programDays").isArray()) {
                var days = result.putArray("programDays");
                for (JsonNode day : content.path("programDays")) {
                    ObjectNode publicDay = days.addObject();
                    copyFields(day, publicDay, "id", "date", "day", "title", "titleKm", "titleEn", "enabled", "period");
                    if (day.path("items").isArray()) {
                        var items = publicDay.putArray("items");
                        day.path("items").forEach(row -> items.add(publicAgendaItem(row)));
                    }
                }
            }
        }
        boolean menuDisabledInColumn = columnSections != null && columnSections.path("menu").isBoolean()
                && !columnSections.path("menu").asBoolean();
        boolean menuDisabledInContent = content.path("enabledSections").path("menu").isBoolean()
                && !content.path("enabledSections").path("menu").asBoolean();
        JsonNode menu = content.path("eventMenuV1");
        if (!menuDisabledInColumn && !menuDisabledInContent && menu.path("enabled").asBoolean(false)) {
            ObjectNode publicMenu = result.putObject("eventMenuV1");
            copyFields(menu, publicMenu, "enabled", "titleKm", "titleEn", "subtitleKm", "subtitleEn",
                    "showDescriptions", "showDietaryTags");
            var items = publicMenu.putArray("items");
            for (JsonNode item : menu.path("items")) {
                if (item.path("enabled").asBoolean(true)
                        && !(item.path("nameKm").asText("").isBlank() && item.path("nameEn").asText("").isBlank())) {
                    copyFields(item, items.addObject(), "id", "category", "day", "mealPeriod", "iconKey", "nameKm", "nameEn",
                            "descriptionKm", "descriptionEn", "dietaryTags", "allergens", "imageUrl");
                }
            }
        }
        boolean giftDisabledInColumn = columnSections != null && columnSections.path("gift").isBoolean()
                && !columnSections.path("gift").asBoolean();
        boolean giftDisabledInContent = content.path("enabledSections").path("gift").isBoolean()
                && !content.path("enabledSections").path("gift").asBoolean();
        if (!giftDisabledInColumn && !giftDisabledInContent) {
            copyFields(content, result, "giftNote", "qrGiftUrl", "bankName", "bankAccountName", "bankAccountNumber");
            for (String khqrKey : List.of("khqrDollar", "khqrRiel")) {
                if (content.path(khqrKey).isObject()) {
                    copyFields(content.path(khqrKey), result.putObject(khqrKey),
                            "bankName", "accountName", "accountNumber", "qrUrl", "currency", "note");
                }
            }
            if (content.path("gift").isArray()) {
                var safeGift = result.putArray("gift");
                for (JsonNode entry : content.path("gift")) {
                    if (entry.isObject()) {
                        copyFields(entry, safeGift.addObject(),
                                "id", "currency", "bank", "account", "accountName", "number", "accountNumber",
                                "note", "qrImage", "qrUrl", "qrValue");
                    }
                }
            }
        }
        return result.toString();
    }

    private JsonNode parseSectionsNode(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return objectMapper.readTree(raw);
        } catch (Exception ignored) {
            return null;
        }
    }

    private ObjectNode publicAgendaItem(JsonNode source) {
        ObjectNode item = objectMapper.createObjectNode();
        copyFields(source, item, "id", "date", "day", "dayId", "dayTitle", "time", "timeText", "startTime",
                "endTime", "title", "titleKm", "titleEn", "name", "label", "enabled", "period", "iconKey",
                "description", "descriptionKm", "descriptionEn", "location", "locationKm", "locationEn", "imageUrl");
        return item;
    }

    private void copyFields(JsonNode source, ObjectNode target, String... fields) {
        for (String field : fields) {
            JsonNode value = source.get(field);
            if (value != null && (value.isValueNode() || ((field.equals("dietaryTags") || field.equals("allergens")) && value.isArray()))) {
                target.set(field, value);
            }
        }
    }

    @Transactional(readOnly = true)
    public PublicSeatLookupResponse lookupSeat(String slug, PublicSeatLookupRequest request, String clientIp) {
        String ipKey = safeIp(clientIp);
        rateLimitService.check("welcome-seat-lookup:" + slug + ":" + ipKey, 45, Duration.ofMinutes(1));
        String failureKey = "welcome-seat-verify-fail:" + slug + ":" + ipKey;
        EventWelcomeQr config = requireActiveWelcomeAccess(slug, request.welcomeToken());
        UserInvitation event = config.getInvitation();
        SeatLookupMode mode = resolveMode(config);

        if (mode == SeatLookupMode.DISABLED) {
            return new PublicSeatLookupResponse("DISABLED", SeatLookupMode.DISABLED.name(), List.of(), null, null);
        }

        if (mode == SeatLookupMode.NAME_ONLY) {
            return lookupBySmartName(event, config, request, failureKey);
        }

        rateLimitService.assertAllowed(failureKey, 10);
        String name = normalizeName(request.query());
        String proof = Objects.toString(request.verificationCode(), "").strip();
        if (proof.isEmpty()) {
            return new PublicSeatLookupResponse("VERIFICATION_REQUIRED", SeatLookupMode.VERIFIED.name(), List.of(), null, null);
        }
        Guest guest = name.isEmpty() || request.candidateId() != null ? null : findVerifiedGuest(event.getId(), name, proof);
        if (guest != null) {
            return buildMatchedResponse(event, config.getWelcomeToken(), guest, SeatLookupMode.VERIFIED);
        }
        rateLimitService.check(failureKey, 10, Duration.ofMinutes(5));
        return new PublicSeatLookupResponse("VERIFICATION_FAILED", SeatLookupMode.VERIFIED.name(), List.of(), null, null);
    }

    private PublicSeatLookupResponse lookupBySmartName(
            UserInvitation event,
            EventWelcomeQr config,
            PublicSeatLookupRequest request,
            String failureKey
    ) {
        String candidateRef = Objects.toString(request.candidateRef(), "").strip();
        if (!candidateRef.isEmpty()) {
            Long guestId = verifyCandidateRef(event.getId(), config.getWelcomeToken(), candidateRef);
            if (guestId == null) {
                return new PublicSeatLookupResponse("NO_MATCH", SeatLookupMode.NAME_ONLY.name(), List.of(), null, null);
            }
            Guest guest = guestRepository.findByIdAndInvitationId(guestId, event.getId()).orElse(null);
            if (guest == null) {
                return new PublicSeatLookupResponse("NO_MATCH", SeatLookupMode.NAME_ONLY.name(), List.of(), null, null);
            }
            if (requiresDuplicateDisambiguation(event.getId(), guest)) {
                String proof = Objects.toString(request.verificationCode(), "").strip();
                if (proof.isEmpty()) {
                    return new PublicSeatLookupResponse("VERIFICATION_REQUIRED", SeatLookupMode.NAME_ONLY.name(), List.of(), null, null);
                }
                rateLimitService.assertAllowed(failureKey, 10);
                if (!matchesGuestProof(guest, proof)) {
                    rateLimitService.check(failureKey, 10, Duration.ofMinutes(5));
                    return new PublicSeatLookupResponse("VERIFICATION_FAILED", SeatLookupMode.NAME_ONLY.name(), List.of(), null, null);
                }
            }
            return buildMatchedResponse(event, config.getWelcomeToken(), guest, SeatLookupMode.NAME_ONLY);
        }

        String normalizedQuery = KhmerSearchNormalizer.normalize(request.query());
        String compactQuery = KhmerSearchNormalizer.compactKey(normalizedQuery);
        if (KhmerSearchNormalizer.meaningfulLength(normalizedQuery) < 2) {
            return new PublicSeatLookupResponse("QUERY_TOO_SHORT", SeatLookupMode.NAME_ONLY.name(), List.of(), null, null);
        }

        List<Guest> allGuests = guestRepository.findByInvitationIdOrderByGuestGroupAscTableNumberAscGuestNameAsc(event.getId());
        Map<String, List<Guest>> nameBuckets = new HashMap<>();
        for (Guest g : allGuests) {
            String key = KhmerSearchNormalizer.compactKey(KhmerSearchNormalizer.normalize(g.getGuestName()));
            if (!key.isEmpty()) {
                nameBuckets.computeIfAbsent(key, ignored -> new ArrayList<>()).add(g);
            }
        }

        record ScoredGuest(Guest guest, int tier, String normalizedName) {}
        List<ScoredGuest> scored = new ArrayList<>();
        for (Guest g : allGuests) {
            int tier = KhmerSearchNormalizer.rank(g.getGuestName(), normalizedQuery, compactQuery);
            if (tier >= 0) {
                scored.add(new ScoredGuest(g, tier, KhmerSearchNormalizer.normalize(g.getGuestName())));
            }
        }
        if (scored.isEmpty()) {
            return new PublicSeatLookupResponse("NO_MATCH", SeatLookupMode.NAME_ONLY.name(), List.of(), null, null);
        }

        scored.sort(Comparator
                .comparingInt(ScoredGuest::tier)
                .thenComparing(ScoredGuest::normalizedName)
                .thenComparingLong(sg -> sg.guest().getId()));

        List<PublicSeatLookupResponse.Candidate> candidates = new ArrayList<>();
        for (ScoredGuest sg : scored.stream().limit(MAX_NAME_SEARCH_SUGGESTIONS).toList()) {
            Guest g = sg.guest();
            String key = KhmerSearchNormalizer.compactKey(sg.normalizedName());
            List<Guest> sameName = nameBuckets.getOrDefault(key, List.of());
            boolean isDuplicate = sameName.size() > 1;
            String safeHint = isDuplicate ? safePublicDisambiguationHint(g) : null;
            boolean needsProof = isDuplicate && !hasDistinctHint(sameName, g);
            candidates.add(new PublicSeatLookupResponse.Candidate(
                    null,
                    signCandidateRef(event.getId(), config.getWelcomeToken(), g.getId()),
                    g.getGuestName(),
                    needsProof ? "PHONE_LAST_4" : "NONE",
                    safeHint
            ));
        }
        return new PublicSeatLookupResponse("CANDIDATES", SeatLookupMode.NAME_ONLY.name(), candidates, null, null);
    }

    private boolean requiresDuplicateDisambiguation(Long invitationId, Guest target) {
        String key = KhmerSearchNormalizer.compactKey(KhmerSearchNormalizer.normalize(target.getGuestName()));
        if (key.isEmpty()) return false;
        List<Guest> all = guestRepository.findByInvitationIdOrderByGuestGroupAscTableNumberAscGuestNameAsc(invitationId);
        List<Guest> sameName = all.stream()
                .filter(g -> key.equals(KhmerSearchNormalizer.compactKey(KhmerSearchNormalizer.normalize(g.getGuestName()))))
                .toList();
        return sameName.size() > 1 && !hasDistinctHint(sameName, target);
    }

    private boolean hasDistinctHint(List<Guest> sameName, Guest target) {
        String hint = safePublicDisambiguationHint(target);
        if (hint == null) return false;
        long matchingHints = sameName.stream()
                .filter(g -> hint.equals(safePublicDisambiguationHint(g)))
                .count();
        return matchingHints == 1;
    }

    private String safePublicDisambiguationHint(Guest guest) {
        List<String> parts = new ArrayList<>();
        String side = Objects.toString(guest.getSideType(), "").strip();
        if (!side.isEmpty()) {
            String upper = side.toUpperCase(Locale.ROOT);
            if ("GROOM".equals(upper)) parts.add("ខាងកូនកំលោះ · Groom side");
            else if ("BRIDE".equals(upper)) parts.add("ខាងកូនក្រមុំ · Bride side");
            else if ("BOTH".equals(upper)) parts.add("រួមគ្នា · Shared");
        }
        String group = Objects.toString(guest.getGuestGroup(), "").strip();
        if (!group.isEmpty() && !looksSensitive(group)) {
            parts.add(group);
        }
        return parts.isEmpty() ? null : String.join(" · ", parts);
    }

    private boolean looksSensitive(String value) {
        return value.contains("@") || value.matches(".*\\d{4,}.*");
    }

    private String signCandidateRef(Long invitationId, String welcomeToken, Long guestId) {
        String payloadRaw = invitationId + ":" + guestId;
        String payload = Base64.getUrlEncoder().withoutPadding().encodeToString(payloadRaw.getBytes(StandardCharsets.UTF_8));
        byte[] sig = computeCandidateHmac(welcomeToken, payload);
        String sigEncoded = Base64.getUrlEncoder().withoutPadding().encodeToString(sig);
        return payload + "." + sigEncoded;
    }

    private Long verifyCandidateRef(Long expectedInvitationId, String welcomeToken, String candidateRef) {
        int dot = candidateRef.indexOf('.');
        if (dot <= 0 || dot >= candidateRef.length() - 1) {
            return null;
        }
        String payload = candidateRef.substring(0, dot);
        String sigPart = candidateRef.substring(dot + 1);
        byte[] expectedSig = computeCandidateHmac(welcomeToken, payload);
        byte[] actualSig;
        try {
            actualSig = Base64.getUrlDecoder().decode(sigPart);
        } catch (IllegalArgumentException e) {
            return null;
        }
        if (!MessageDigest.isEqual(expectedSig, actualSig)) {
            return null;
        }
        try {
            String decoded = new String(Base64.getUrlDecoder().decode(payload), StandardCharsets.UTF_8);
            int colon = decoded.indexOf(':');
            if (colon <= 0) return null;
            long invId = Long.parseLong(decoded.substring(0, colon));
            long guestId = Long.parseLong(decoded.substring(colon + 1));
            return invId == expectedInvitationId && guestId > 0 ? guestId : null;
        } catch (RuntimeException e) {
            return null;
        }
    }

    private byte[] computeCandidateHmac(String welcomeToken, String payload) {
        try {
            String secret = appProperties.getJwt().getSecret() + ":" + welcomeToken;
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new IllegalStateException("Could not compute candidate HMAC", e);
        }
    }

    private boolean matchesGuestProof(Guest guest, String proof) {
        String digits = digitsOnly(proof);
        if (digits.length() == 4 && proof.codePoints().allMatch(Character::isDigit)) {
            String phone = digitsOnly(guest.getPhone());
            return phone.length() >= 4 && constantTimeEquals(phone.substring(phone.length() - 4), digits);
        }
        return guest.getInviteToken() != null && constantTimeEquals(guest.getInviteToken(), proof);
    }

    private Guest findVerifiedGuest(Long invitationId, String name, String proof) {
        String digits = digitsOnly(proof);
        if (digits.length() != 4 || !proof.codePoints().allMatch(Character::isDigit)) {
            return guestRepository.findByInvitationIdAndInviteToken(invitationId, proof)
                    .filter(guest -> constantTimeEquals(guest.getInviteToken(), proof)
                            && normalizeName(guest.getGuestName()).equalsIgnoreCase(name))
                    .orElse(null);
        }
        var sameName = guestRepository.findByInvitationIdAndGuestNameIgnoreCaseOrderByIdAsc(
                invitationId, name, PageRequest.of(0, MAX_SAME_NAME_GUESTS + 1));
        if (sameName.size() > MAX_SAME_NAME_GUESTS) return null;
        var matches = sameName.stream()
                .filter(guest -> normalizeName(guest.getGuestName()).equalsIgnoreCase(name))
                .filter(guest -> {
                    String phone = digitsOnly(guest.getPhone());
                    return phone.length() >= 4 && constantTimeEquals(phone.substring(phone.length() - 4), digits);
                })
                .limit(2).toList();
        return matches.size() == 1 ? matches.getFirst() : null;
    }

    private String normalizeName(String value) {
        return Normalizer.normalize(Objects.toString(value, "").strip(), Normalizer.Form.NFC);
    }

    private SeatLookupMode resolveMode(EventWelcomeQr config) {
        return config.getSeatLookupMode() == null ? SeatLookupMode.VERIFIED : config.getSeatLookupMode();
    }

    @Transactional(readOnly = true)
    public PublicGuestPortalResponse publicGuestPortal(String slug, String guestToken, String welcomeToken, String clientIp) {
        rateLimitService.check("welcome-guest-portal:" + slug + ":" + safeIp(clientIp), 45, Duration.ofMinutes(1));
        EventWelcomeQr config = requireActiveWelcomeAccess(slug, welcomeToken);
        UserInvitation event = config.getInvitation();
        SeatLookupMode mode = resolveMode(config);
        if (mode == SeatLookupMode.DISABLED) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Guest portal seating access is disabled for this event");
        }
        String rawRef = Objects.toString(guestToken, "").strip();
        if (rawRef.startsWith("g1.")) {
            rawRef = rawRef.substring(3);
        }
        Long guestId = rawRef.isEmpty() ? null : verifyCandidateRef(event.getId(), config.getWelcomeToken(), rawRef);
        if (guestId == null) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Invalid or expired guest portal token");
        }
        Guest guest = guestRepository.findByIdAndInvitationId(guestId, event.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Guest not found for this event"));
        PublicSeatLookupResponse seatResponse = buildMatchedResponse(event, config.getWelcomeToken(), guest, mode);
        String rsvpStatus = rsvpService != null ? rsvpService.guestResponseStatus(event.getId(), guest.getId()) : "PENDING";
        return new PublicGuestPortalResponse(
                guest.getGuestName(),
                rsvpStatus,
                guest.getSeatCount(),
                seatResponse.match(),
                seatResponse.floorPlan()
        );
    }

    private PublicSeatLookupResponse buildMatchedResponse(UserInvitation event, String welcomeToken, Guest guest, SeatLookupMode mode) {
        GuestSeatAssignment assignment = seatAssignmentRepository
                .findByInvitationIdAndGuestId(event.getId(), guest.getId())
                .orElse(null);

        List<EventTable> tables = tableRepository.findByInvitationIdOrderBySortOrderAscTableNameAsc(event.getId());
        SeatingLayoutRequest.LayoutData layoutData = loadLayoutData(event.getId());
        Map<Long, SeatingLayoutRequest.Point> positions = layoutData == null || layoutData.positions() == null
                ? Map.of()
                : layoutData.positions();

        EventTable matchedTable = assignment != null ? assignment.getTable() : findTableByName(tables, guest.getTableNumber());
        Long matchedTableId = matchedTable != null ? matchedTable.getId() : null;
        String tableName = matchedTable != null ? matchedTable.getTableName() : guest.getTableNumber();
        String tableLabel = matchedTable != null ? matchedTable.getTableLabel() : null;
        String seatLabel = assignment != null ? assignment.getSeatLabel() : null;
        Integer seatCount = assignment != null ? assignment.getSeatCount() : guest.getSeatCount();

        boolean assigned = matchedTableId != null || (tableName != null && !tableName.isBlank());
        String[] directions = buildDirections(positions.get(matchedTableId == null ? -1L : matchedTableId),
                layoutData == null ? null : layoutData.venue(), tableName);

        String guestPortalToken = "g1." + signCandidateRef(event.getId(), welcomeToken, guest.getId());
        PublicSeatLookupResponse.SeatMatch match = new PublicSeatLookupResponse.SeatMatch(
                guest.getGuestName(),
                assigned,
                matchedTableId,
                tableName,
                tableLabel,
                seatLabel,
                seatCount,
                directions[0],
                directions[1],
                guestPortalToken
        );

        List<PublicSeatLookupResponse.TableMarker> markers = new ArrayList<>();
        for (int i = 0; i < tables.size(); i++) {
            EventTable t = tables.get(i);
            SeatingLayoutRequest.Point pt = positions.get(t.getId());
            double x = pt != null && pt.x() != null ? pt.x() : defaultTableX(i, tables.size());
            double y = pt != null && pt.y() != null ? pt.y() : defaultTableY(i, tables.size());
            markers.add(new PublicSeatLookupResponse.TableMarker(
                    t.getId(), t.getTableName(), t.getTableLabel(), t.getCapacity(), x, y
            ));
        }

        PublicSeatLookupResponse.FloorPlanView floorPlan = assigned
                ? new PublicSeatLookupResponse.FloorPlanView(markers, layoutData == null ? null : layoutData.venue())
                : null;

        return new PublicSeatLookupResponse("MATCHED", mode.name(), List.of(), match, floorPlan);
    }

    private EventTable findTableByName(List<EventTable> tables, String tableNumber) {
        if (tableNumber == null || tableNumber.isBlank()) return null;
        String normalized = tableNumber.trim();
        return tables.stream()
                .filter(t -> t.getTableName() != null && t.getTableName().equalsIgnoreCase(normalized))
                .findFirst()
                .orElse(null);
    }

    private SeatingLayoutRequest.LayoutData loadLayoutData(Long invitationId) {
        return seatingLayoutRepository.findById(invitationId)
                .map(layout -> {
                    try {
                        return objectMapper.readValue(layout.getLayoutJson(), SeatingLayoutRequest.LayoutData.class);
                    } catch (Exception ignored) {
                        return null;
                    }
                })
                .orElse(null);
    }

    private String[] buildDirections(SeatingLayoutRequest.Point table, SeatingLayoutRequest.Venue venue, String tableName) {
        SeatingLayoutRequest.Point entrance = venue == null ? null : venue.entrance();
        if (table == null || table.x() == null || entrance == null || entrance.x() == null) {
            return new String[]{null, null};
        }
        double dx = table.x() - entrance.x();
        return new String[]{
                dx < -12 ? "តុ " + tableName + " ស្ថិតនៅខាងឆ្វេងច្រកចូលនៅលើប្លង់។"
                        : dx > 12 ? "តុ " + tableName + " ស្ថិតនៅខាងស្ដាំច្រកចូលនៅលើប្លង់។" : null,
                dx < -12 ? "Table " + tableName + " is left of the entrance on the map."
                        : dx > 12 ? "Table " + tableName + " is right of the entrance on the map." : null
        };
    }

    private double defaultTableX(int index, int total) {
        int cols = Math.max(2, Math.min(4, (int) Math.ceil(Math.sqrt(Math.max(1, total)))));
        int col = index % cols;
        return 18.0 + (col * (64.0 / Math.max(1, cols - 1)));
    }

    private double defaultTableY(int index, int total) {
        int cols = Math.max(2, Math.min(4, (int) Math.ceil(Math.sqrt(Math.max(1, total)))));
        int row = index / cols;
        int rows = Math.max(1, (int) Math.ceil((double) total / cols));
        return rows == 1 ? 50.0 : 28.0 + (row * (46.0 / Math.max(1, rows - 1)));
    }

    private String digitsOnly(String value) {
        if (value == null) return "";
        StringBuilder sb = new StringBuilder();
        value.codePoints().map(codePoint -> Character.digit(codePoint, 10))
                .filter(digit -> digit >= 0).forEach(sb::append);
        return sb.toString();
    }

    @Transactional(readOnly = true)
    public EventWelcomeQr getConfigOptional(UserInvitation event) {
        if (event == null || event.getId() == null) return null;
        return welcomeQrRepository.findById(event.getId()).orElse(null);
    }

    @Transactional(readOnly = true)
    public boolean allowsInvitationMemories(UserInvitation event) {
        EventWelcomeQr config = getConfigOptional(event);
        if (config != null && !config.isMemoriesEnabled()) return false;
        JsonNode sections = parseSectionsNode(event.getEnabledSections());
        JsonNode content = parseSectionsNode(event.getContentJson());
        JsonNode section = sections == null ? null : sections.get("memories");
        JsonNode contentSection = content == null ? null : content.path("enabledSections").get("memories");
        if (section != null && section.isBoolean() && !section.asBoolean()) return false;
        if (contentSection != null && contentSection.isBoolean() && !contentSection.asBoolean()) return false;
        return (section != null && section.isBoolean() && section.asBoolean())
                || (contentSection != null && contentSection.isBoolean() && contentSection.asBoolean());
    }

    private EventWelcomeQr getOrCreateConfig(UserInvitation event) {
        entityManager.lock(event, LockModeType.PESSIMISTIC_WRITE);
        return welcomeQrRepository.findById(event.getId()).orElseGet(() -> {
            EventWelcomeQr created = new EventWelcomeQr();
            created.setInvitation(event);
            created.setWelcomeToken(generateUniqueToken());
            created.setSeatLookupMode(SeatLookupMode.VERIFIED);
            created.setMemoriesEnabled(true);
            created.setGuestUploadsEnabled(false);
            created.setAutoApprovePhotographer(true);
            return welcomeQrRepository.saveAndFlush(created);
        });
    }

    private WelcomeQrResponse toOwnerResponse(UserInvitation event, EventWelcomeQr config) {
        String slug = (event.getSlug() == null || event.getSlug().isBlank())
                ? "invitation-" + event.getId()
                : event.getSlug();
        String baseUrl = appProperties.getInvitation().getPublicBaseUrl();
        if (baseUrl == null || baseUrl.isBlank()) {
            baseUrl = "http://localhost:5173";
        }
        baseUrl = baseUrl.replaceAll("/+$", "");
        String welcomeUrl = baseUrl + "/welcome/" + encode(slug) + "?w=" + encode(config.getWelcomeToken());
        String qrUri = config.getRevokedAt() == null ? qrCodeService.renderDataUri(welcomeUrl) : null;
        return new WelcomeQrResponse(
                event.getId(),
                slug,
                welcomeUrl,
                qrUri,
                "WELCOME_ENTRANCE",
                config.getRevokedAt() == null ? "ACTIVE" : "REVOKED",
                resolveMode(config).name(),
                config.isMemoriesEnabled(),
                config.isGuestUploadsEnabled(),
                config.isAutoApprovePhotographer(),
                config.getUpdatedAt(),
                config.getRotatedAt(),
                config.getRevokedAt()
        );
    }

    private String generateUniqueToken() {
        byte[] bytes = new byte[24];
        String token;
        do {
            SECURE_RANDOM.nextBytes(bytes);
            token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        } while (welcomeQrRepository.existsByWelcomeToken(token));
        return token;
    }

    private boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) return false;
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }

    private String safeIp(String ip) {
        return ip == null || ip.isBlank() ? "unknown" : ip.trim();
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }
}
