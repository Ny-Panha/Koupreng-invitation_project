package com.koupreng.backend.welcome.application;

import com.fasterxml.jackson.databind.ObjectMapper;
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
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
public class WelcomeHubService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int MAX_CANDIDATES = 8;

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
            RateLimitService rateLimitService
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
                invitationService.sanitizePublicContent(event),
                config.getSeatLookupMode().name(),
                config.isMemoriesEnabled(),
                config.isGuestUploadsEnabled(),
                approvedMemories
        );
    }

    @Transactional(readOnly = true)
    public PublicSeatLookupResponse lookupSeat(String slug, PublicSeatLookupRequest request, String clientIp) {
        String ipKey = safeIp(clientIp);
        rateLimitService.check("welcome-seat-lookup:" + slug + ":" + ipKey, 30, Duration.ofMinutes(1));
        rateLimitService.assertAllowed("welcome-seat-verify-fail:" + slug + ":" + ipKey, 10);

        EventWelcomeQr config = requireActiveWelcomeAccess(slug, request.welcomeToken());
        UserInvitation event = config.getInvitation();
        SeatLookupMode mode = config.getSeatLookupMode();

        if (request.candidateId() != null) {
            Optional<Guest> candidateOpt = guestRepository.findByIdAndInvitationId(request.candidateId(), event.getId());
            if (candidateOpt.isEmpty()) {
                rateLimitService.check("welcome-seat-verify-fail:" + slug + ":" + ipKey, 10, Duration.ofMinutes(5));
                return new PublicSeatLookupResponse("VERIFICATION_FAILED", mode.name(), List.of(), null, null);
            }
            Guest guest = candidateOpt.get();
            if (mode == SeatLookupMode.VERIFIED && !verifyGuestIdentity(guest, request.verificationCode())) {
                rateLimitService.check("welcome-seat-verify-fail:" + slug + ":" + ipKey, 10, Duration.ofMinutes(5));
                return new PublicSeatLookupResponse("VERIFICATION_FAILED", mode.name(), List.of(), null, null);
            }
            return buildMatchedResponse(event, guest, mode);
        }

        String rawQuery = request.query() == null ? "" : request.query().trim();
        if (rawQuery.length() < 2) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Enter at least 2 characters of your name");
        }

        List<Guest> matches = guestRepository.search(event.getId(), rawQuery).stream()
                .filter(g -> g.getGuestName() != null && g.getGuestName().toLowerCase(Locale.ROOT).contains(rawQuery.toLowerCase(Locale.ROOT)))
                .limit(MAX_CANDIDATES)
                .toList();

        if (matches.isEmpty()) {
            return new PublicSeatLookupResponse("NOT_FOUND", mode.name(), List.of(), null, null);
        }

        if (mode == SeatLookupMode.NAME_ONLY && matches.size() == 1) {
            return buildMatchedResponse(event, matches.getFirst(), mode);
        }

        List<PublicSeatLookupResponse.Candidate> candidates = matches.stream()
                .map(guest -> toMaskedCandidate(guest, mode))
                .toList();
        return new PublicSeatLookupResponse("CANDIDATES", mode.name(), candidates, null, null);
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
        String[] directions = buildDirections(matchedTableId, positions, layoutData == null ? null : layoutData.venue(), tableName);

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

    private String[] buildDirections(Long tableId, Map<Long, SeatingLayoutRequest.Point> positions, SeatingLayoutRequest.Venue venue, String tableName) {
        if (tableId == null || positions == null || !positions.containsKey(tableId)) {
            if (tableName == null || tableName.isBlank()) {
                return new String[]{
                        "សូមទាក់ទងក្រុមការងារទទួលភ្ញៀវនៅច្រកចូល ដើម្បីរៀបចំកន្លែងអង្គុយជូនលោកអ្នក។",
                        "Please check with our welcome desk at the entrance for your table assignment."
                };
            }
            return new String[]{
                    "សូមអញ្ជើញទៅកាន់តុលេខ " + tableName + " តាមស្លាកសញ្ញាណែនាំក្នុងសាល។",
                    "Proceed to Table " + tableName + " inside the reception hall."
            };
        }
        SeatingLayoutRequest.Point tablePt = positions.get(tableId);
        SeatingLayoutRequest.Point entrance = venue != null ? venue.entrance() : new SeatingLayoutRequest.Point(50.0, 92.0);
        double dx = tablePt.x() - (entrance != null && entrance.x() != null ? entrance.x() : 50.0);
        double dy = tablePt.y() - (entrance != null && entrance.y() != null ? entrance.y() : 92.0);

        String sideEn = dx < -12 ? "toward the left side" : dx > 12 ? "toward the right side" : "along the center aisle";
        String sideKm = dx < -12 ? "ទៅខាងឆ្វេង" : dx > 12 ? "ទៅខាងស្ដាំ" : "តាមច្រកកណ្ដាល";
        String depthEn = tablePt.y() < 35 ? "near the front stage" : tablePt.y() < 65 ? "in the middle section" : "near the entrance area";
        String depthKm = tablePt.y() < 35 ? "ជិតឆាកធំ" : tablePt.y() < 65 ? "នៅផ្នែកកណ្ដាលសាល" : "ជិតច្រកចូល";

        if (dy > 10) {
            return new String[]{
                    "ពីច្រកចូល សូមដើរ" + sideKm + " (" + depthKm + ") ទៅកាន់តុ " + tableName + "។",
                    "From the entrance, head " + sideEn + ", " + depthEn + " to Table " + tableName + "."
            };
        }
        return new String[]{
                "ពីច្រកចូល សូមដើរត្រង់" + sideKm + " ឆ្ពោះទៅ" + depthKm + " រកតុ " + tableName + "។",
                "From the entrance, walk forward " + sideEn + ", " + depthEn + " to Table " + tableName + "."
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

    private PublicSeatLookupResponse.Candidate toMaskedCandidate(Guest guest, SeatLookupMode mode) {
        String digits = digitsOnly(guest.getPhone());
        boolean hasPhone4 = digits.length() >= 4;
        String method = mode == SeatLookupMode.NAME_ONLY
                ? "SELECT_ONLY"
                : (hasPhone4 ? "PHONE_LAST_4" : "INVITE_CODE");
        String hint = hasPhone4 ? ("••" + digits.substring(digits.length() - 2)) : null;
        return new PublicSeatLookupResponse.Candidate(
                guest.getId(),
                maskGuestName(guest.getGuestName()),
                method,
                hint
        );
    }

    private boolean verifyGuestIdentity(Guest guest, String verificationCode) {
        if (verificationCode == null || verificationCode.isBlank()) {
            return false;
        }
        String candidate = verificationCode.trim();
        String inviteToken = guest.getInviteToken();
        if (inviteToken != null && !inviteToken.isBlank()) {
            if (constantTimeEquals(inviteToken, candidate)) {
                return true;
            }
            if (candidate.length() >= 8 && inviteToken.toLowerCase(Locale.ROOT).startsWith(candidate.toLowerCase(Locale.ROOT))) {
                return true;
            }
        }
        String phoneDigits = digitsOnly(guest.getPhone());
        String codeDigits = digitsOnly(candidate);
        if (phoneDigits.length() >= 4 && codeDigits.length() == 4) {
            return constantTimeEquals(phoneDigits.substring(phoneDigits.length() - 4), codeDigits);
        }
        return false;
    }

    private String maskGuestName(String rawName) {
        if (rawName == null || rawName.isBlank()) return "Guest";
        String trimmed = rawName.trim();
        String[] parts = trimmed.split("\\s+");
        if (parts.length == 1) {
            int cpCount = trimmed.codePointCount(0, trimmed.length());
            if (cpCount <= 2) return trimmed;
            int cut = trimmed.offsetByCodePoints(0, Math.min(3, cpCount - 1));
            return trimmed.substring(0, cut) + "…";
        }
        StringBuilder sb = new StringBuilder(parts[0]);
        for (int i = 1; i < parts.length; i++) {
            String p = parts[i];
            if (p.isEmpty()) continue;
            int firstEnd = p.offsetByCodePoints(0, 1);
            sb.append(' ').append(p, 0, firstEnd).append("••");
        }
        return sb.toString();
    }

    private String digitsOnly(String value) {
        if (value == null) return "";
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            if (c >= '0' && c <= '9') sb.append(c);
        }
        return sb.toString();
    }

    @Transactional(readOnly = true)
    public EventWelcomeQr getConfigOptional(UserInvitation event) {
        if (event == null || event.getId() == null) return null;
        return welcomeQrRepository.findById(event.getId()).orElse(null);
    }

    private EventWelcomeQr getOrCreateConfig(UserInvitation event) {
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
                config.getSeatLookupMode().name(),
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
