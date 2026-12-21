package com.koupreng.backend.rsvp.application;

import com.koupreng.backend.invitation.application.EventAccessPolicy.Permission;
import com.koupreng.backend.invitation.application.InvitationService;
import com.koupreng.backend.notification.application.NotificationService;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.rsvp.api.dto.RsvpRequest;
import com.koupreng.backend.rsvp.api.dto.RsvpResponse;
import com.koupreng.backend.rsvp.api.dto.RsvpSummaryResponse;
import com.koupreng.backend.rsvp.api.dto.RsvpUpdateRequest;
import com.koupreng.backend.guest.domain.Guest;
import com.koupreng.backend.rsvp.domain.Rsvp;
import com.koupreng.backend.invitation.domain.UserInvitation;
import com.koupreng.backend.rsvp.domain.RsvpStatus;
import com.koupreng.backend.guest.infrastructure.persistence.GuestRepository;
import com.koupreng.backend.rsvp.infrastructure.persistence.RsvpRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.never;

class RsvpServiceTests {

    @Test
    void publicWishOverloadsNeverReadPrivateMessagesEvenWithGuestAccess() {
        Fixture fixture = fixture();
        assertEquals(List.of(), fixture.service.publicWishes("wedding"));
        assertEquals(List.of(), fixture.service.publicWishes("wedding", "access", "guest"));
        assertEquals(List.of(), fixture.service.publicWishes("wedding", "guest"));
        verify(fixture.invitationService).requirePublishedInvitationForRsvp("wedding", false);
        verify(fixture.invitationService).requirePublishedInvitationForRsvp("wedding", false, "access", "guest");
        verify(fixture.invitationService).requirePublicInvitationForView("wedding", "guest");
        verify(fixture.rsvpRepository, never()).findByInvitationIdAndMessageIsNotNullOrderByRespondedAtDesc(any());
        verify(fixture.rsvpRepository, never()).findByInvitationIdOrderByRespondedAtDesc(any());
    }

    @Test
    void publicWishesReturnOnlyConsentedAndApprovedMessages() {
        Fixture fixture = fixture();
        UserInvitation invitation = invitation(LocalDate.now().plusDays(5));
        Rsvp approved = new Rsvp();
        approved.setId(91L);
        approved.setGuest(guest(invitation));
        approved.setMessage("Blessings to your new home!");
        approved.setWishPublicConsent(true);
        approved.setWishApproved(true);
        when(fixture.invitationService.requirePublishedInvitationForRsvp("housewarming", false, null, null))
                .thenReturn(invitation);
        when(fixture.rsvpRepository
                .findByInvitationIdAndMessageIsNotNullAndWishPublicConsentTrueAndWishApprovedTrueOrderByRespondedAtDesc(10L))
                .thenReturn(List.of(approved));

        var result = fixture.service.publicWishes("housewarming", null, null);
        assertEquals(1, result.size());
        assertEquals("Blessings to your new home!", result.getFirst().getMessage());
        assertEquals(true, result.getFirst().isWishApproved());
        assertEquals(true, result.getFirst().isWishPublicConsent());
        verify(fixture.rsvpRepository, never()).findByInvitationIdAndMessageIsNotNullOrderByRespondedAtDesc(any());
    }

    @Test
    void approveWishRequiresGuestConsentAndPersistsApproval() {
        Fixture fixture = fixture();
        Authentication auth = mock(Authentication.class);
        UserInvitation invitation = invitation(LocalDate.now().plusDays(5));
        Rsvp privateWish = new Rsvp();
        privateWish.setId(92L);
        privateWish.setGuest(guest(invitation));
        privateWish.setMessage("Private note");
        privateWish.setWishPublicConsent(false);
        when(fixture.rsvpRepository.findByIdAndInvitationId(92L, 10L)).thenReturn(Optional.of(privateWish));
        assertThrows(ApiException.class, () -> fixture.service.approveWish(auth, 10L, 92L, null));

        privateWish.setWishPublicConsent(true);
        var approved = fixture.service.approveWish(auth, 10L, 92L, "Warm congratulations!");
        assertEquals(true, approved.isWishApproved());
        assertEquals("Warm congratulations!", approved.getMessage());
        verify(fixture.rsvpRepository).save(privateWish);
    }

    @Test
    void privateWishesRemainAvailableToAuthorizedOrganizers() {
        Fixture fixture = fixture();
        Authentication organizer = mock(Authentication.class);
        Rsvp rsvp = new Rsvp();
        rsvp.setId(88L);
        rsvp.setGuest(guest(invitation(null)));
        rsvp.setMessage("Private family message");
        when(fixture.rsvpRepository.findByInvitationIdAndMessageIsNotNullOrderByRespondedAtDesc(10L)).thenReturn(List.of(rsvp));
        var wishes = fixture.service.wishes(organizer, 10L);
        assertEquals("Private family message", wishes.getFirst().getMessage());
        verify(fixture.invitationService).requireEventPermission(organizer, 10L, Permission.MANAGE_RSVP);
    }

    @Test
    void wishModerationUsesTextOnlyUpdateInsteadOfDeletingAttendance() {
        Fixture fixture = fixture();
        Authentication authentication = mock(Authentication.class);
        Rsvp existing = new Rsvp();
        existing.setId(88L);
        existing.setResponseStatus(RsvpStatus.ATTENDING);
        existing.setAttendeeCount(2);
        existing.setMessage("Wish text");
        when(fixture.rsvpRepository.findByIdAndInvitationId(88L, 10L)).thenReturn(Optional.of(existing));
        fixture.service.moderateWish(authentication, 10L, 88L);
        verify(fixture.invitationService).requireEventPermission(authentication, 10L, Permission.MANAGE_RSVP);
        verify(fixture.rsvpRepository).clearWishByIdAndInvitationId(88L, 10L);
        verify(fixture.rsvpRepository, never()).delete(any());
        verify(fixture.rsvpRepository, never()).save(any());
        assertEquals(RsvpStatus.ATTENDING, existing.getResponseStatus());
        assertEquals(2, existing.getAttendeeCount());
    }

    @Test
    void nonOwnerCannotModerateWish() {
        Fixture fixture = fixture();
        Authentication authentication = mock(Authentication.class);
        when(fixture.invitationService.requireEventPermission(authentication, 10L, Permission.MANAGE_RSVP))
                .thenThrow(new ApiException(HttpStatus.FORBIDDEN, "Forbidden"));
        assertThrows(ApiException.class, () -> fixture.service.moderateWish(authentication, 10L, 88L));
        verify(fixture.rsvpRepository, never()).clearWishByIdAndInvitationId(any(), any());
    }

    @Test
    void genericVisitorCannotModifyGuestByKnowingEmail() {
        Fixture fixture = fixture();
        UserInvitation invitation = invitation(LocalDate.now().plusDays(5));
        Guest existing = guest(invitation);
        when(fixture.invitationService.requirePublishedInvitationForRsvp("samnang-sreyneang", false))
                .thenReturn(invitation);
        when(fixture.guestRepository.findByInvitationIdAndEmailIgnoreCase(10L, "known@example.com"))
                .thenReturn(Optional.of(existing));
        RsvpRequest request = request(RsvpStatus.NOT_ATTENDING, 0);
        request.setEmail("known@example.com");
        ApiException exception = assertThrows(ApiException.class,
                () -> fixture.service.submitPublic("samnang-sreyneang", request));
        assertEquals(HttpStatus.CONFLICT, exception.getStatus());
        verify(fixture.rsvpRepository, never()).save(any(Rsvp.class));
        verify(fixture.guestRepository, never()).save(any(Guest.class));
    }

    @Test
    void genericNewVisitorResponseDoesNotDiscloseGuestCapabilities() {
        Fixture fixture = fixture();
        when(fixture.invitationService.requirePublishedInvitationForRsvp("samnang-sreyneang", false))
                .thenReturn(invitation(LocalDate.now().plusDays(5)));
        when(fixture.guestRepository.save(any(Guest.class))).thenAnswer(invocation -> {
            Guest guest = invocation.getArgument(0);
            guest.setId(21L);
            return guest;
        });
        RsvpResponse response = fixture.service.submitPublic("samnang-sreyneang", request(RsvpStatus.ATTENDING, 2));
        assertEquals(RsvpStatus.ATTENDING, response.getResponseStatus());
        assertEquals(2, response.getAttendeeCount());
        assertNull(response.getInviteToken());
        assertNull(response.getQrCodeUrl());
    }

    @Test
    void publicTokenRsvpUpdatesExistingGuestResponse() {
        Fixture fixture = fixture();
        UserInvitation invitation = invitation(LocalDate.now().plusDays(5));
        Guest guest = guest(invitation);
        Rsvp existing = new Rsvp();
        existing.setId(88L);
        existing.setInvitation(invitation);
        existing.setGuest(guest);

        when(fixture.invitationService.requirePublishedInvitationForRsvp("samnang-sreyneang", true))
                .thenReturn(invitation);
        when(fixture.guestRepository.findByInvitationIdAndInviteToken(10L, "token"))
                .thenReturn(Optional.of(guest));
        when(fixture.rsvpRepository.findByInvitationIdAndGuestId(10L, 20L))
                .thenReturn(Optional.of(existing));

        RsvpResponse response = fixture.service.submitPublicWithToken("samnang-sreyneang", "token", request(RsvpStatus.ATTENDING, 2));

        assertEquals(88L, response.getId());
        assertEquals(RsvpStatus.ATTENDING, response.getResponseStatus());
        assertEquals(2, response.getAttendeeCount());
        verify(fixture.notificationService).sendRsvpConfirmation(existing);
        verify(fixture.notificationService).notifyOwnerRsvpReceived(existing);
    }

    @Test
    void attendingRsvpRequiresAtLeastOneAttendee() {
        Fixture fixture = fixture();
        UserInvitation invitation = invitation(LocalDate.now().plusDays(5));
        Guest guest = guest(invitation);
        when(fixture.invitationService.requirePublishedInvitationForRsvp("samnang-sreyneang", true))
                .thenReturn(invitation);
        when(fixture.guestRepository.findByInvitationIdAndInviteToken(10L, "token"))
                .thenReturn(Optional.of(guest));

        ApiException exception = assertThrows(
                ApiException.class,
                () -> fixture.service.submitPublicWithToken("samnang-sreyneang", "token", request(RsvpStatus.ATTENDING, 0))
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatus());
    }

    @Test
    void ownerCanUpdateRsvpStatus() {
        Fixture fixture = fixture();
        Authentication authentication = mock(Authentication.class);
        Rsvp existing = new Rsvp();
        existing.setId(88L);
        existing.setInvitation(invitation(LocalDate.now().plusDays(5)));
        existing.setGuest(guest(existing.getInvitation()));
        existing.setResponseStatus(RsvpStatus.MAYBE);
        existing.setAttendeeCount(0);

        when(fixture.rsvpRepository.findByIdAndInvitationId(88L, 10L))
                .thenReturn(Optional.of(existing));

        RsvpUpdateRequest request = new RsvpUpdateRequest();
        request.setResponseStatus(RsvpStatus.ATTENDING);
        request.setAttendeeCount(2);
        request.setMessage("See you soon");

        RsvpResponse response = fixture.service.update(authentication, 10L, 88L, request);

        assertEquals(RsvpStatus.ATTENDING, response.getResponseStatus());
        assertEquals(2, response.getAttendeeCount());
        assertEquals("See you soon", response.getMessage());
    }

    @Test
    void publicRsvpAfterDeadlineFails() {
        Fixture fixture = fixture();
        when(fixture.invitationService.requirePublishedInvitationForRsvp("late", false))
                .thenReturn(invitation(LocalDate.now().minusDays(1)));

        ApiException exception = assertThrows(
                ApiException.class,
                () -> fixture.service.submitPublic("late", request(RsvpStatus.ATTENDING, 1))
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatus());
    }

    @Test
    void summaryReturnsCounts() {
        Fixture fixture = fixture();
        Authentication authentication = mock(Authentication.class);
        when(fixture.guestRepository.countByInvitationId(10L)).thenReturn(5L);
        RsvpRepository.SummaryCounts counts = mock(RsvpRepository.SummaryCounts.class);
        when(fixture.rsvpRepository.summarizeByInvitationId(10L)).thenReturn(counts);
        when(counts.getAttending()).thenReturn(2L);
        when(counts.getNotAttending()).thenReturn(1L);
        when(counts.getMaybe()).thenReturn(1L);
        when(counts.getTotalAttendeeCount()).thenReturn(4L);
        when(fixture.rsvpRepository.countPendingGuests(10L)).thenReturn(1L);

        RsvpSummaryResponse response = fixture.service.summary(authentication, 10L);

        assertEquals(5, response.getTotalGuests());
        assertEquals(2, response.getAttending());
        assertEquals(1, response.getNotAttending());
        assertEquals(1, response.getMaybe());
        assertEquals(1, response.getPending());
        assertEquals(4, response.getTotalAttendeeCount());
        verify(fixture.invitationService).requireEventPermission(authentication, 10L, Permission.MANAGE_RSVP);
        verify(fixture.rsvpRepository, never()).countByInvitationIdAndResponseStatus(any(), any());
        verify(fixture.rsvpRepository, never()).sumAttendeeCountByInvitationIdAndStatus(any(), any());
    }

    @Test
    void ownerCanListRsvps() {
        Fixture fixture = fixture();
        Rsvp rsvp = new Rsvp();
        rsvp.setId(1L);
        rsvp.setInvitation(invitation(LocalDate.now().plusDays(5)));
        when(fixture.rsvpRepository.findByInvitationIdOrderByRespondedAtDesc(10L)).thenReturn(List.of(rsvp));

        List<RsvpResponse> responses = fixture.service.list(mock(Authentication.class), 10L);

        assertEquals(1, responses.size());
    }

    @Test
    void enforcesAuthorizedGuestSeatLimitWhenSeatCountIsConfigured() {
        Fixture fixture = fixture();
        UserInvitation invitation = invitation(LocalDate.now().plusDays(5));
        Guest guest = guest(invitation);
        guest.setSeatCount(2);

        when(fixture.invitationService.requirePublishedInvitationForRsvp("samnang-sreyneang", true))
                .thenReturn(invitation);
        when(fixture.guestRepository.findByInvitationIdAndInviteToken(10L, "token"))
                .thenReturn(Optional.of(guest));

        ApiException ex = assertThrows(ApiException.class,
                () -> fixture.service.submitPublicWithToken("samnang-sreyneang", "token", request(RsvpStatus.ATTENDING, 4)));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        verify(fixture.rsvpRepository, never()).save(any(Rsvp.class));
    }

    private Fixture fixture() {
        RsvpRepository rsvpRepository = mock(RsvpRepository.class);
        GuestRepository guestRepository = mock(GuestRepository.class);
        InvitationService invitationService = mock(InvitationService.class);
        NotificationService notificationService = mock(NotificationService.class);
        RsvpService service = new RsvpService(
                rsvpRepository,
                guestRepository,
                invitationService,
                notificationService
        );

        when(rsvpRepository.save(any(Rsvp.class))).thenAnswer(invocation -> {
            Rsvp rsvp = invocation.getArgument(0);
            if (rsvp.getId() == null) {
                rsvp.setId(30L);
            }
            return rsvp;
        });

        return new Fixture(service, rsvpRepository, guestRepository, invitationService, notificationService);
    }

    private RsvpRequest request(RsvpStatus status, Integer count) {
        RsvpRequest request = new RsvpRequest();
        request.setGuestName("Sophea");
        request.setResponseStatus(status);
        request.setAttendeeCount(count);
        return request;
    }

    private UserInvitation invitation(LocalDate deadline) {
        UserInvitation invitation = new UserInvitation();
        invitation.setId(10L);
        invitation.setSlug("samnang-sreyneang");
        invitation.setRsvpDeadline(deadline);
        return invitation;
    }

    private Guest guest(UserInvitation invitation) {
        Guest guest = new Guest();
        guest.setId(20L);
        guest.setInvitation(invitation);
        guest.setGuestName("Sophea");
        guest.setInviteToken("token");
        return guest;
    }

    private record Fixture(
            RsvpService service,
            RsvpRepository rsvpRepository,
            GuestRepository guestRepository,
            InvitationService invitationService,
            NotificationService notificationService
    ) {
    }
}
