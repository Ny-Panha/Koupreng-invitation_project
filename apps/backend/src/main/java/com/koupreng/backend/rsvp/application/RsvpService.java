package com.koupreng.backend.rsvp.application;

import com.koupreng.backend.invitation.application.EventAccessPolicy.Permission;
import com.koupreng.backend.invitation.application.InvitationService;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.rsvp.api.dto.RsvpRequest;
import com.koupreng.backend.rsvp.api.dto.RsvpResponse;
import com.koupreng.backend.rsvp.api.dto.RsvpSummaryResponse;
import com.koupreng.backend.rsvp.api.dto.RsvpUpdateRequest;
import com.koupreng.backend.rsvp.api.dto.WishResponse;
import com.koupreng.backend.guest.domain.Guest;
import com.koupreng.backend.rsvp.domain.Rsvp;
import com.koupreng.backend.invitation.domain.UserInvitation;
import com.koupreng.backend.rsvp.domain.RsvpStatus;
import com.koupreng.backend.guest.infrastructure.persistence.GuestRepository;
import com.koupreng.backend.rsvp.infrastructure.persistence.RsvpRepository;
import com.koupreng.backend.notification.application.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class RsvpService {

    private static final Logger log = LoggerFactory.getLogger(RsvpService.class);

    private final RsvpRepository rsvpRepository;
    private final GuestRepository guestRepository;
    private final InvitationService invitationService;
    private final NotificationService notificationService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.koupreng.backend.entitlement.application.EntitlementService entitlementService;

    public RsvpService(
            RsvpRepository rsvpRepository,
            GuestRepository guestRepository,
            InvitationService invitationService,
            NotificationService notificationService
    ) {
        this.rsvpRepository = rsvpRepository;
        this.guestRepository = guestRepository;
        this.invitationService = invitationService;
        this.notificationService = notificationService;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public RsvpResponse submitPublic(String slug, RsvpRequest request) {
        UserInvitation invitation = invitationService.requirePublishedInvitationForRsvp(slug, false);
        return submitPublicForInvitation(invitation, request);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public RsvpResponse submitPublic(String slug, String accessToken, RsvpRequest request) {
        UserInvitation invitation = invitationService.requirePublishedInvitationForRsvp(slug, false, accessToken, null);
        return submitPublicForInvitation(invitation, request);
    }

    private RsvpResponse submitPublicForInvitation(UserInvitation invitation, RsvpRequest request) {
        validateDeadline(invitation);
        if (reusableGuest(invitation.getId(), request).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "RSVP_GUEST_LINK_REQUIRED",
                    "Use your personalized guest invitation link to update an existing RSVP");
        }
        Guest guest = createPublicGuest(invitation, request);
        guest.setInvitationViewedAt(Instant.now());
        guest.setSendStatus("RESPONDED");
        guestRepository.save(guest);
        Rsvp saved = upsertRsvp(invitation, guest, request);
        notifyRsvpRecorded(saved);
        return RsvpResponse.publicSubmission(saved);
    }

    @Transactional
    public RsvpResponse submitPublicWithToken(String slug, String inviteToken, RsvpRequest request) {
        UserInvitation invitation = invitationService.requirePublishedInvitationForRsvp(slug, true);
        validateDeadline(invitation);
        Guest guest = guestRepository.findByInvitationIdAndInviteToken(invitation.getId(), inviteToken)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Guest invitation link not found"));
        guest.setInvitationViewedAt(Instant.now());
        guest.setSendStatus("RESPONDED");
        guestRepository.save(guest);
        Rsvp saved = upsertRsvp(invitation, guest, request);
        notifyRsvpRecorded(saved);
        return RsvpResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public RsvpSummaryResponse publicSummary(String slug) {
        UserInvitation invitation = invitationService.requirePublishedInvitationForRsvp(slug, false);
        return summaryForInvitation(invitation.getId());
    }

    @Transactional(readOnly = true)
    public RsvpSummaryResponse publicSummary(String slug, String accessToken, String inviteToken) {
        UserInvitation invitation = invitationService.requirePublishedInvitationForRsvp(
                slug,
                false,
                accessToken,
                inviteToken
        );
        return summaryForInvitation(invitation.getId());
    }

    @Transactional(readOnly = true)
    public List<WishResponse> publicWishes(String slug) {
        return approvedWishes(invitationService.requirePublishedInvitationForRsvp(slug, false));
    }

    @Transactional(readOnly = true)
    public List<WishResponse> publicWishes(String slug, String accessToken, String inviteToken) {
        return approvedWishes(invitationService.requirePublishedInvitationForRsvp(
                slug,
                false,
                accessToken,
                inviteToken
        ));
    }

    @Transactional(readOnly = true)
    public List<RsvpResponse> publicWishes(String slug, String inviteToken) {
        invitationService.requirePublicInvitationForView(slug, inviteToken);
        return List.of();
    }

    @Transactional(readOnly = true)
    public List<RsvpResponse> list(Authentication authentication, Long invitationId) {
        invitationService.requireEventPermission(authentication, invitationId, Permission.MANAGE_RSVP);
        return rsvpRepository.findByInvitationIdOrderByRespondedAtDesc(invitationId).stream()
                .map(RsvpResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public RsvpSummaryResponse summary(Authentication authentication, Long invitationId) {
        invitationService.requireEventPermission(authentication, invitationId, Permission.MANAGE_RSVP);
        return summaryForInvitation(invitationId);
    }

    @org.springframework.beans.factory.annotation.Autowired
    private com.koupreng.backend.notification.application.TelegramOwnerNotifications telegramNotifications;

    @Transactional
    public RsvpResponse update(
            Authentication authentication,
            Long invitationId,
            Long rsvpId,
            RsvpUpdateRequest request
    ) {
        invitationService.requireEventPermission(authentication, invitationId, Permission.MANAGE_RSVP);
        Rsvp rsvp = rsvpRepository.findByIdAndInvitationId(rsvpId, invitationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "RSVP not found"));
        RsvpStatus status = request.getResponseStatus() == null
                ? rsvp.getResponseStatus()
                : request.getResponseStatus();
        if (status == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "RSVP status is required");
        }
        Integer requestedAttendeeCount = request.getAttendeeCount() == null
                ? rsvp.getAttendeeCount()
                : request.getAttendeeCount();
        int count = attendeeCount(status, requestedAttendeeCount);
        boolean changed = status != rsvp.getResponseStatus() || !java.util.Objects.equals(count, rsvp.getAttendeeCount());
        rsvp.setResponseStatus(status);
        rsvp.setAttendeeCount(count);
        if (request.getMessage() != null) {
            String updatedMessage = trimToNull(request.getMessage());
            rsvp.setMessage(updatedMessage);
            if (updatedMessage == null) {
                rsvp.setWishPublicConsent(false);
                rsvp.setWishApproved(false);
            }
        }
        Rsvp saved = rsvpRepository.save(rsvp);
        if (changed && telegramNotifications != null) telegramNotifications.rsvp(saved);
        return RsvpResponse.from(saved);
    }

    @Transactional
    public void delete(Authentication authentication, Long invitationId, Long rsvpId) {
        invitationService.requireEventPermission(authentication, invitationId, Permission.MANAGE_RSVP);
        Rsvp rsvp = rsvpRepository.findByIdAndInvitationId(rsvpId, invitationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "RSVP not found"));
        rsvpRepository.delete(rsvp);
    }

    @Transactional(readOnly = true)
    public List<WishResponse> wishes(Authentication authentication, Long invitationId) {
        invitationService.requireEventPermission(authentication, invitationId, Permission.MANAGE_RSVP);
        return wishesForInvitation(invitationId);
    }

    @Transactional
    public void moderateWish(Authentication authentication, Long invitationId, Long wishId) {
        invitationService.requireEventPermission(authentication, invitationId, Permission.MANAGE_RSVP);
        rsvpRepository.findByIdAndInvitationId(wishId, invitationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Wish not found"));
        // Bulk update touches only text, preserving attendance and respondedAt.
        rsvpRepository.clearWishByIdAndInvitationId(wishId, invitationId);
    }

    @Transactional
    public WishResponse approveWish(Authentication authentication, Long invitationId, Long wishId, String message) {
        invitationService.requireEventPermission(authentication, invitationId, Permission.MANAGE_RSVP);
        Rsvp rsvp = rsvpRepository.findByIdAndInvitationId(wishId, invitationId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Wish not found"));
        String approvedMessage = trimToNull(message) != null ? trimToNull(message) : trimToNull(rsvp.getMessage());
        if (approvedMessage == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Wish message is required");
        }
        if (!rsvp.isWishPublicConsent()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Guest did not consent to sharing this wish publicly");
        }
        rsvp.setMessage(approvedMessage);
        rsvp.setWishApproved(true);
        return WishResponse.from(rsvpRepository.save(rsvp));
    }

    @Transactional(readOnly = true)
    public List<WishResponse> listApprovedWishesForEvent(UserInvitation invitation) {
        return approvedWishes(invitation);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public WishResponse submitWelcomeWish(UserInvitation invitation, String guestName, String message) {
        String cleanName = trimToNull(guestName);
        String cleanMessage = trimToNull(message);
        if (cleanName == null || cleanMessage == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Guest name and wish message are required");
        }
        RsvpRequest req = new RsvpRequest();
        req.setGuestName(cleanName);
        req.setResponseStatus(RsvpStatus.ATTENDING);
        req.setAttendeeCount(1);
        req.setMessage(cleanMessage);
        req.setWishPublicConsent(true);
        Guest guest = createPublicGuest(invitation, req);
        guest.setInvitationViewedAt(Instant.now());
        guest.setSendStatus("RESPONDED");
        guestRepository.save(guest);
        Rsvp saved = upsertRsvp(invitation, guest, req);
        notifyRsvpRecorded(saved);
        return WishResponse.from(saved);
    }

    private List<WishResponse> approvedWishes(UserInvitation invitation) {
        if (invitation == null) {
            return List.of();
        }
        return rsvpRepository
                .findByInvitationIdAndMessageIsNotNullAndWishPublicConsentTrueAndWishApprovedTrueOrderByRespondedAtDesc(
                        invitation.getId())
                .stream()
                .filter(rsvp -> trimToNull(rsvp.getMessage()) != null)
                .map(WishResponse::from)
                .toList();
    }

    private RsvpSummaryResponse summaryForInvitation(Long invitationId) {
        long totalGuests = guestRepository.countByInvitationId(invitationId);
        RsvpRepository.SummaryCounts counts = rsvpRepository.summarizeByInvitationId(invitationId);
        long pending = rsvpRepository.countPendingGuests(invitationId);
        return RsvpSummaryResponse.builder()
                .totalGuests(totalGuests)
                .attending(counts.getAttending())
                .notAttending(counts.getNotAttending())
                .maybe(counts.getMaybe())
                .pending(pending)
                .totalAttendeeCount(counts.getTotalAttendeeCount())
                .build();
    }

    private List<WishResponse> wishesForInvitation(Long invitationId) {
        return rsvpRepository.findByInvitationIdAndMessageIsNotNullOrderByRespondedAtDesc(invitationId).stream()
                .filter(rsvp -> trimToNull(rsvp.getMessage()) != null)
                .map(WishResponse::from)
                .toList();
    }

    private Rsvp upsertRsvp(UserInvitation invitation, Guest guest, RsvpRequest request) {
        if (request.getResponseStatus() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "RSVP status is required");
        }
        int attendeeCount = attendeeCount(request.getResponseStatus(), request.getAttendeeCount());
        validateAuthorizedGuestLimit(guest, attendeeCount);
        Rsvp rsvp = rsvpRepository.findByInvitationIdAndGuestId(invitation.getId(), guest.getId())
                .orElseGet(Rsvp::new);
        boolean changed = request.getResponseStatus() != rsvp.getResponseStatus()
                || !java.util.Objects.equals(attendeeCount, rsvp.getAttendeeCount());
        rsvp.setInvitation(invitation);
        rsvp.setGuest(guest);
        rsvp.setResponseStatus(request.getResponseStatus());
        rsvp.setAttendeeCount(attendeeCount);
        String normalizedMessage = trimToNull(request.getMessage());
        boolean messageChanged = !java.util.Objects.equals(normalizedMessage, rsvp.getMessage());
        rsvp.setMessage(normalizedMessage);
        rsvp.setMealPreference(trimToNull(request.getMealPreference()));
        rsvp.setWishPublicConsent(normalizedMessage != null && request.isWishPublicConsent());
        if (normalizedMessage == null || !rsvp.isWishPublicConsent() || messageChanged) {
            rsvp.setWishApproved(false);
        }
        Rsvp saved = rsvpRepository.save(rsvp);
        if (changed && telegramNotifications != null) telegramNotifications.rsvp(saved);
        return saved;
    }

    private Optional<Guest> reusableGuest(Long invitationId, RsvpRequest request) {
        String email = trimToNull(request.getEmail());
        if (email != null) {
            Optional<Guest> guest = guestRepository.findByInvitationIdAndEmailIgnoreCase(invitationId, email);
            if (guest.isPresent()) {
                return guest;
            }
        }
        String phone = trimToNull(request.getPhone());
        if (phone != null) {
            return guestRepository.findByInvitationIdAndPhone(invitationId, phone);
        }
        return Optional.empty();
    }

    private Guest createPublicGuest(UserInvitation invitation, RsvpRequest request) {
        String guestName = trimToNull(request.getGuestName());
        if (guestName == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Guest name is required");
        }
        if (entitlementService != null) {
            entitlementService.requireGuestCreation(invitation, 1);
        }
        Guest guest = new Guest();
        guest.setInvitation(invitation);
        guest.setGuestName(guestName);
        guest.setPhone(trimToNull(request.getPhone()));
        guest.setEmail(trimToNull(request.getEmail()));
        guest.setInviteToken(uniqueInviteToken());
        guest.setQrCodeUrl("/i/" + invitation.getSlug() + "?token=" + guest.getInviteToken());
        guest.setInvitationViewedAt(Instant.now());
        return guestRepository.save(guest);
    }

    private int attendeeCount(RsvpStatus status, Integer requestedAttendeeCount) {
        int attendeeCount = requestedAttendeeCount == null
                ? (status == RsvpStatus.NOT_ATTENDING ? 0 : 1)
                : requestedAttendeeCount;
        if (attendeeCount < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Attendee count must be zero or greater");
        }
        if (status == RsvpStatus.NOT_ATTENDING) {
            return 0;
        }
        if (status == RsvpStatus.ATTENDING && attendeeCount < 1) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Attending RSVP must include at least one attendee");
        }
        return attendeeCount;
    }

    @Transactional(readOnly = true)
    public String guestResponseStatus(Long invitationId, Long guestId) {
        if (invitationId == null || guestId == null) {
            return "PENDING";
        }
        return rsvpRepository.findByInvitationIdAndGuestId(invitationId, guestId)
                .map(rsvp -> rsvp.getResponseStatus() != null ? rsvp.getResponseStatus().name() : "PENDING")
                .orElse("PENDING");
    }

    private void validateAuthorizedGuestLimit(Guest guest, int attendeeCount) {
        if (guest != null && guest.getSeatCount() != null && guest.getSeatCount() > 0 && attendeeCount > guest.getSeatCount()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Attendee count exceeds the guests authorized for your invitation (max " + guest.getSeatCount() + ")");
        }
    }

    private void validateDeadline(UserInvitation invitation) {
        if (invitation.getRsvpDeadline() != null && LocalDate.now().isAfter(invitation.getRsvpDeadline())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "RSVP deadline has passed");
        }
    }

    private String uniqueInviteToken() {
        String token;
        do {
            token = UUID.randomUUID().toString().replace("-", "");
        } while (guestRepository.existsByInviteToken(token));
        return token;
    }

    private void notifyRsvpRecorded(Rsvp rsvp) {
        try {
            notificationService.sendRsvpConfirmation(rsvp);
            notificationService.notifyOwnerRsvpReceived(rsvp);
        } catch (RuntimeException exception) {
            log.warn("Could not create RSVP notification for RSVP {}", rsvp.getId(), exception);
        }
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
