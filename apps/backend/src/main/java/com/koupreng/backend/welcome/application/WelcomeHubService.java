package com.koupreng.backend.welcome.application;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.JsonNode;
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
                SeatLookupMode.VERIFIED.name(),
                config.isMemoriesEnabled(),
                config.isGuestUploadsEnabled(),
                config.isMemoriesEnabled() ? approvedMemories : 0L
        );
    }

    private String publicHubContent(UserInvitation event) {
        ObjectNode result = objectMapper.createObjectNode();
        JsonNode content;
        try {
            content = objectMapper.readTree(invitationService.sanitizePublicContent(event));
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            return result.toString();
        }
        copyFields(content, result, "eventTimezone", "showSchedule");
        if (content.path("enabledSections").path("schedule").isBoolean()
                && !content.path("enabledSections").path("schedule").asBoolean()) {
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
        JsonNode menu = content.path("eventMenuV1");
        if (menu.path("enabled").asBoolean(false)) {
            ObjectNode publicMenu = result.putObject("eventMenuV1");
            copyFields(menu, publicMenu, "enabled", "titleKm", "titleEn", "subtitleKm", "subtitleEn",
                    "showDescriptions", "showDietaryTags");
            var items = publicMenu.putArray("items");
            for (JsonNode item : menu.path("items")) {
                if (item.path("enabled").asBoolean(true)
                        && !(item.path("nameKm").asText("").isBlank() && item.path("nameEn").asText("").isBlank())) {
                    copyFields(item, items.addObject(), "id", "category", "iconKey", "nameKm", "nameEn",
                            "descriptionKm", "descriptionEn", "dietaryTags", "imageUrl");
                }
            }
        }
        return result.toString();
    }

    private ObjectNode publicAgendaItem(JsonNode source) {
        ObjectNode item = objectMapper.createObjectNode();
        copyFields(source, item, "id", "date", "day", "dayId", "dayTitle", "time", "timeText", "startTime",
                "endTime", "title", "titleKm", "titleEn", "name", "label", "enabled", "period", "iconKey");
        return item;
    }

    private void copyFields(JsonNode source, ObjectNode target, String... fields) {
        for (String field : fields) {
            JsonNode value = source.get(field);
            if (value != null && (value.isValueNode() || field.equals("dietaryTags") && value.isArray())) {
                target.set(field, value);
            }
        }
    }

    @Transactional(readOnly = true)
    public PublicSeatLookupResponse lookupSeat(String slug, PublicSeatLookupRequest request, String clientIp) {
        String ipKey = safeIp(clientIp);
        rateLimitService.check("welcome-seat-lookup:" + slug + ":" + ipKey, 30, Duration.ofMinutes(1));
        String failureKey = "welcome-seat-verify-fail:" + slug + ":" + ipKey;
        rateLimitService.assertAllowed(failureKey, 10);
        EventWelcomeQr config = requireActiveWelcomeAccess(slug, request.welcomeToken());
        UserInvitation event = config.getInvitation();
        String name = normalizeName(request.query());
        String proof = Objects.toString(request.verificationCode(), "").strip();
        if (proof.isEmpty()) {
            return new PublicSeatLookupResponse("VERIFICATION_REQUIRED", SeatLookupMode.VERIFIED.name(), List.of(), null, null);
        }
        Guest guest = name.isEmpty() || request.candidateId() != null ? null : findVerifiedGuest(event.getId(), name, proof);
        if (guest != null) {
            return buildMatchedResponse(event, guest, SeatLookupMode.VERIFIED);
        }
        rateLimitService.check(failureKey, 10, Duration.ofMinutes(5));
        return new PublicSeatLookupResponse("VERIFICATION_FAILED", SeatLookupMode.VERIFIED.name(), List.of(), null, null);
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

    private PublicSeatLookupResponse buildMatchedResponse(UserInvitation event, Guest guest, SeatLookupMode mode) {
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

        PublicSeatLookupResponse.SeatMatch match = new PublicSeatLookupResponse.SeatMatch(
                guest.getGuestName(),
                assigned,
                matchedTableId,
                tableName,
                tableLabel,
                seatLabel,
                seatCount,
                directions[0],
                directions[1]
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
                SeatLookupMode.VERIFIED.name(),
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
