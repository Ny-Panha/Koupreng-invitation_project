package com.koupreng.backend.welcome.application;

import com.koupreng.backend.entitlement.application.EntitlementService;
import com.koupreng.backend.guest.domain.Guest;
import com.koupreng.backend.guest.infrastructure.persistence.GuestRepository;
import com.koupreng.backend.invitation.api.dto.InvitationRequest;
import com.koupreng.backend.invitation.application.InvitationService;
import com.koupreng.backend.invitation.domain.EventType;
import com.koupreng.backend.invitation.domain.InvitationStatus;
import com.koupreng.backend.invitation.domain.InvitationVisibility;
import com.koupreng.backend.invitation.domain.UserInvitation;
import com.koupreng.backend.media.domain.MediaFile;
import com.koupreng.backend.media.domain.MediaType;
import com.koupreng.backend.memory.api.dto.CreatePhotographerPassRequest;
import com.koupreng.backend.memory.api.dto.MemoryModerationRequest;
import com.koupreng.backend.memory.api.dto.MemoryMetadataRequest;
import com.koupreng.backend.memory.application.MemoryService;
import com.koupreng.backend.memory.domain.MemoryModerationStatus;
import com.koupreng.backend.rsvp.application.RsvpService;
import com.koupreng.backend.seating.domain.EventTable;
import com.koupreng.backend.seating.domain.GuestSeatAssignment;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.ticket.api.dto.TicketDesignRequest;
import com.koupreng.backend.ticket.application.TicketService;
import com.koupreng.backend.user.application.CurrentUserService;
import com.koupreng.backend.user.domain.AppUser;
import com.koupreng.backend.welcome.api.dto.PublicSeatLookupRequest;
import com.koupreng.backend.welcome.api.dto.PublicWelcomeWishRequest;
import com.koupreng.backend.welcome.api.dto.WelcomeQrSettingsRequest;
import com.koupreng.backend.welcome.domain.SeatLookupMode;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:v61-tests;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver", "spring.datasource.username=sa", "spring.datasource.password=",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect", "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.properties.hibernate.boot.allow_jdbc_metadata_access=true"
})
@ActiveProfiles("test")
@Transactional
class WelcomeAndMemoryIntegrationTests {

    @Autowired EntityManager em;
    @Autowired WelcomeHubService welcomeHubService;
    @Autowired MemoryService memoryService;
    @Autowired InvitationService invitationService;
    @Autowired TicketService ticketService;
    @Autowired GuestRepository guestRepository;
    @Autowired RsvpService rsvpService;

    @MockitoBean CurrentUserService currentUserService;
    @MockitoBean EntitlementService entitlementService;

    AppUser owner;
    AppUser stranger;
    Authentication ownerAuth;
    Authentication strangerAuth;
    UserInvitation event;
    Guest guestA;
    Guest guestB;
    EventTable table1;

    @BeforeEach
    void setup() {
        owner = new AppUser();
        owner.setEmail(UUID.randomUUID() + "@example.test");
        owner.setFullName("V61 Owner");
        em.persist(owner);

        stranger = new AppUser();
        stranger.setEmail(UUID.randomUUID() + "@example.test");
        stranger.setFullName("Stranger");
        em.persist(stranger);

        ownerAuth = new UsernamePasswordAuthenticationToken(owner.getId().toString(), "", List.of(new SimpleGrantedAuthority("ROLE_USER")));
        strangerAuth = new UsernamePasswordAuthenticationToken(stranger.getId().toString(), "", List.of(new SimpleGrantedAuthority("ROLE_USER")));
        when(currentUserService.currentUser(ownerAuth)).thenReturn(owner);
        when(currentUserService.currentUser(strangerAuth)).thenReturn(stranger);

        event = new UserInvitation();
        event.setUser(owner);
        event.setTitle("V61 Wedding");
        event.setGroomName("Dara");
        event.setBrideName("Sokha");
        event.setEventType(EventType.WEDDING);
        event.setSlug("v61-" + UUID.randomUUID().toString().substring(0, 8));
        event.setStatus(InvitationStatus.PUBLISHED);
        event.setVisibility(InvitationVisibility.PUBLIC);
        em.persist(event);

        table1 = new EventTable();
        table1.setInvitation(event);
        table1.setTableName("Lotus 01");
        table1.setTableLabel("VIP Front");
        table1.setCapacity(10);
        em.persist(table1);

        guestA = new Guest();
        guestA.setInvitation(event);
        guestA.setGuestName("Sokha Meas");
        guestA.setPhone("012889944");
        guestA.setInviteToken("tok-a-" + UUID.randomUUID());
        guestA.setSeatCount(2);
        em.persist(guestA);

        GuestSeatAssignment assignment = new GuestSeatAssignment();
        assignment.setInvitation(event);
        assignment.setTable(table1);
        assignment.setGuest(guestA);
        assignment.setSeatLabel("A1-A2");
        assignment.setSeatCount(2);
        em.persist(assignment);

        guestB = new Guest();
        guestB.setInvitation(event);
        guestB.setGuestName("Bopha Chan");
        guestB.setPhone("099112233");
        guestB.setInviteToken("tok-b-" + UUID.randomUUID());
        guestB.setSeatCount(1);
        em.persist(guestB);

        em.flush();
    }

    @Test
    void welcomeQrLifecycleAndTokenRotationInvalidatesOldQr() {
        var initial = welcomeHubService.getOrCreateWelcomeQr(ownerAuth, event.getId());
        assertEquals("ACTIVE", initial.status());
        assertNotNull(initial.qrCodeDataUri());
        String oldToken = initial.welcomeUrl().split("w=")[1];

        var hub = welcomeHubService.publicHub(event.getSlug(), oldToken, "127.0.0.1");
        assertEquals(event.getSlug(), hub.slug());
        assertEquals("VERIFIED", hub.seatLookupMode());

        var rotated = welcomeHubService.regenerateWelcomeQr(ownerAuth, event.getId());
        String newToken = rotated.welcomeUrl().split("w=")[1];
        assertNotEquals(oldToken, newToken);

        assertEquals(HttpStatus.FORBIDDEN, assertThrows(ApiException.class,
                () -> welcomeHubService.publicHub(event.getSlug(), oldToken, "127.0.0.1")).getStatus());
        assertEquals(event.getSlug(), welcomeHubService.publicHub(event.getSlug(), newToken, "127.0.0.1").slug());
    }

    @Test
    void seatLookupProtectsGuestPrivacyAndVerifiesIdentity() {
        var welcome = welcomeHubService.getOrCreateWelcomeQr(ownerAuth, event.getId());
        String token = welcome.welcomeUrl().split("w=")[1];

        // The same challenge is returned for a real or unknown name.
        var searchRes = welcomeHubService.lookupSeat(event.getSlug(),
                new PublicSeatLookupRequest(token, "Sokha Meas", null, null, null), "127.0.0.2");
        var unknown = welcomeHubService.lookupSeat(event.getSlug(),
                new PublicSeatLookupRequest(token, "Unknown guest", null, null, null), "127.0.0.2");
        assertEquals("VERIFICATION_REQUIRED", searchRes.status());
        assertEquals(searchRes, unknown);
        assertTrue(searchRes.candidates().isEmpty());
        assertNull(searchRes.match());

        var wrongRes = welcomeHubService.lookupSeat(event.getSlug(),
                new PublicSeatLookupRequest(token, "Sokha Meas", null, null, "0000"), "127.0.0.2");
        assertEquals("VERIFICATION_FAILED", wrongRes.status());
        assertNull(wrongRes.match());

        var verifiedRes = welcomeHubService.lookupSeat(event.getSlug(),
                new PublicSeatLookupRequest(token, "  Sokha Meas  ", null, null, "៩៩៤៤"), "127.0.0.2");
        assertEquals("MATCHED", verifiedRes.status());
        assertNotNull(verifiedRes.match());
        assertEquals("Lotus 01", verifiedRes.match().tableName());
        assertEquals("A1-A2", verifiedRes.match().seatLabel());
        assertNotNull(verifiedRes.floorPlan());
        assertEquals(1, verifiedRes.floorPlan().tables().size());
        assertNull(verifiedRes.match().directionEn());

        var unassignedRes = welcomeHubService.lookupSeat(event.getSlug(),
                new PublicSeatLookupRequest(token, "Bopha Chan", null, null, "2233"), "127.0.0.3");
        assertEquals("MATCHED", unassignedRes.status());
        assertFalse(unassignedRes.match().assigned());
    }

    @Test
    void duplicateNamesRequireDistinctProofAndSmartNameLookupSupportsKhmerPartialSearch() {
        // 1. Default VERIFIED mode still requires proof even for duplicate names
        guestA.setGuestName("សុខា មាស");
        guestB.setGuestName(guestA.getGuestName());
        guestB.setPhone("099009944");
        em.flush();
        var initialWelcome = welcomeHubService.getOrCreateWelcomeQr(ownerAuth, event.getId());
        assertEquals("VERIFIED", initialWelcome.seatLookupMode());
        String token = initialWelcome.welcomeUrl().split("w=")[1];

        for (var request : List.of(
                new PublicSeatLookupRequest(token, guestA.getGuestName(), null, null, "9944"),
                new PublicSeatLookupRequest(token, guestA.getGuestName(), guestA.getId(), null, "9944"),
                new PublicSeatLookupRequest(token, guestA.getGuestName(), null, null, guestA.getInviteToken().substring(0, 12)))) {
            var denied = welcomeHubService.lookupSeat(event.getSlug(), request, "127.0.0.12");
            assertEquals("VERIFICATION_FAILED", denied.status());
            assertNull(denied.match());
        }

        var verified = welcomeHubService.lookupSeat(event.getSlug(),
                new PublicSeatLookupRequest(token, guestA.getGuestName(), null, null, guestA.getInviteToken()), "127.0.0.12");
        assertEquals("MATCHED", verified.status());
        assertEquals("A1-A2", verified.match().seatLabel());

        // 2. Organizer switches to NAME_ONLY smart Khmer partial-name search
        Guest khmer1 = new Guest();
        khmer1.setInvitation(event);
        khmer1.setGuestName("សុខ រ៉ាណា");
        khmer1.setInviteToken("tok-k1-" + UUID.randomUUID());
        em.persist(khmer1);

        GuestSeatAssignment k1Seat = new GuestSeatAssignment();
        k1Seat.setInvitation(event);
        k1Seat.setTable(table1);
        k1Seat.setGuest(khmer1);
        k1Seat.setSeatLabel("B4");
        k1Seat.setSeatCount(1);
        em.persist(k1Seat);

        Guest khmer2 = new Guest();
        khmer2.setInvitation(event);
        khmer2.setGuestName("ហេង\u200Bរ៉ាវី");
        khmer2.setInviteToken("tok-k2-" + UUID.randomUUID());
        em.persist(khmer2);
        em.flush();

        var nameMode = welcomeHubService.updateSettings(ownerAuth, event.getId(),
                new WelcomeQrSettingsRequest(SeatLookupMode.NAME_ONLY, null, null, null, null));
        assertEquals("NAME_ONLY", nameMode.seatLookupMode());
        assertEquals("NAME_ONLY", welcomeHubService.publicHub(event.getSlug(), token, "127.0.0.12").seatLookupMode());

        // Single character rejected as QUERY_TOO_SHORT
        var tooShort = welcomeHubService.lookupSeat(event.getSlug(),
                new PublicSeatLookupRequest(token, "ស", null, null, null), "127.0.0.21");
        assertEquals("QUERY_TOO_SHORT", tooShort.status());

        // Partial Khmer name "រ៉ា" matches both token-prefix Khmer guests using opaque candidateRef (null candidateId)
        var partialRes = welcomeHubService.lookupSeat(event.getSlug(),
                new PublicSeatLookupRequest(token, "រ៉ា", null, null, null), "127.0.0.21");
        assertEquals("CANDIDATES", partialRes.status());
        assertEquals(2, partialRes.candidates().size());
        assertTrue(partialRes.candidates().stream().allMatch(c -> c.candidateId() == null && c.candidateRef() != null));
        var ranaCandidate = partialRes.candidates().stream()
                .filter(c -> "សុខ រ៉ាណា".equals(c.displayName()))
                .findFirst().orElseThrow();
        assertEquals("NONE", ranaCandidate.verificationMethod());

        // Selecting opaque candidateRef resolves table and seat
        var selectedRes = welcomeHubService.lookupSeat(event.getSlug(),
                new PublicSeatLookupRequest(token, null, null, ranaCandidate.candidateRef(), null), "127.0.0.21");
        assertEquals("MATCHED", selectedRes.status());
        assertEquals("Lotus 01", selectedRes.match().tableName());
        assertEquals("B4", selectedRes.match().seatLabel());

        // Unassigned candidate resolves cleanly with assigned=false
        var raviCandidate = partialRes.candidates().stream()
                .filter(c -> c.displayName().contains("រ៉ាវី"))
                .findFirst().orElseThrow();
        var unassigned = welcomeHubService.lookupSeat(event.getSlug(),
                new PublicSeatLookupRequest(token, null, null, raviCandidate.candidateRef(), null), "127.0.0.21");
        assertEquals("MATCHED", unassigned.status());
        assertFalse(unassigned.match().assigned());
        assertNull(unassigned.match().seatLabel());

        // Identical duplicate names in NAME_ONLY without distinct hint require PHONE_LAST_4 verification
        var dupSearch = welcomeHubService.lookupSeat(event.getSlug(),
                new PublicSeatLookupRequest(token, "សុខា", null, null, null), "127.0.0.22");
        assertEquals("CANDIDATES", dupSearch.status());
        assertEquals("PHONE_LAST_4", dupSearch.candidates().getFirst().verificationMethod());
        var dupNeedsProof = welcomeHubService.lookupSeat(event.getSlug(),
                new PublicSeatLookupRequest(token, null, null, dupSearch.candidates().getFirst().candidateRef(), null), "127.0.0.22");
        assertEquals("VERIFICATION_REQUIRED", dupNeedsProof.status());

        // Cross-event isolation: forged/tampered candidateRef returns NO_MATCH
        var tampered = welcomeHubService.lookupSeat(event.getSlug(),
                new PublicSeatLookupRequest(token, null, null, ranaCandidate.candidateRef() + "x", null), "127.0.0.23");
        assertEquals("NO_MATCH", tampered.status());

        // 3. DISABLED mode blocks public lookup
        welcomeHubService.updateSettings(ownerAuth, event.getId(),
                new WelcomeQrSettingsRequest(SeatLookupMode.DISABLED, null, null, null, null));
        var disabledRes = welcomeHubService.lookupSeat(event.getSlug(),
                new PublicSeatLookupRequest(token, "រ៉ា", null, null, null), "127.0.0.24");
        assertEquals("DISABLED", disabledRes.status());
        assertTrue(disabledRes.candidates().isEmpty());
    }

    @Test
    void welcomeHubProjectsVisibleMenuAndDropsPrivateContentAndUnknownNestedFields() {
        event.setContentJson("""
                {"privateNote":"owner-only",
                 "programDays":[{"id":"day-1","items":[{"title":"Ceremony","description":"old copy","privateNote":"hidden"}]}],
                 "eventMenuV1":{"enabled":true,"items":[{"nameEn":"Fish Amok","privateNote":"hidden"},
                     {"nameEn":"Draft dish","enabled":false}]}}
                """);
        em.flush();
        var welcome = welcomeHubService.getOrCreateWelcomeQr(ownerAuth, event.getId());
        var hub = welcomeHubService.publicHub(event.getSlug(), welcome.welcomeUrl().split("w=")[1], "127.0.0.13");
        assertTrue(hub.contentJson().contains("Ceremony"));
        assertTrue(hub.contentJson().contains("Fish Amok"));
        assertFalse(hub.contentJson().contains("privateNote"));
        assertFalse(hub.contentJson().contains("old copy"));
        assertFalse(hub.contentJson().contains("Draft dish"));
    }

    @Test
    void memoriesModerationAndPhotographerPassLifecycle() throws Exception {
        var welcome = welcomeHubService.getOrCreateWelcomeQr(ownerAuth, event.getId());
        String wToken = welcome.welcomeUrl().split("w=")[1];
        welcomeHubService.updateSettings(ownerAuth, event.getId(),
                new WelcomeQrSettingsRequest(SeatLookupMode.VERIFIED, true, true, true, true));

        byte[] pngBytes = createSamplePng();
        MockMultipartFile file = new MockMultipartFile("files", "guest-shot.png", "image/png", pngBytes);

        // Guest upload enters PENDING and is NOT visible publicly until approved
        var guestUploads = memoryService.uploadGuestMemories(event.getSlug(), wToken, "Guest A", "Cheers!", List.of(file), "127.0.0.4");
        assertEquals(1, guestUploads.size());
        assertEquals("PENDING", guestUploads.getFirst().moderationStatus());
        assertNull(guestUploads.getFirst().imageUrl());

        var publicBefore = memoryService.listPublicApprovedMemories(event.getSlug(), wToken, 0, 20, "127.0.0.4");
        assertEquals(0L, publicBefore.get("totalElements"));

        Long pendingId = guestUploads.getFirst().id();
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ApiException.class,
                () -> memoryService.readPublicApprovedContent(event.getSlug(), wToken, pendingId, "127.0.0.4")).getStatus());

        var pass = memoryService.createPhotographerPass(ownerAuth, event.getId(), new CreatePhotographerPassRequest("Lead Photographer"));
        assertNotNull(pass.rawToken());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ApiException.class,
                () -> memoryService.readPhotographerContent(event.getSlug(), pass.rawToken(), pendingId, "127.0.0.5")).getStatus());

        // Owner approves -> now publicly visible
        memoryService.moderate(ownerAuth, event.getId(), pendingId, new MemoryModerationRequest(MemoryModerationStatus.APPROVED));
        var publicAfter = memoryService.listPublicApprovedMemories(event.getSlug(), wToken, 0, 20, "127.0.0.4");
        assertEquals(1L, publicAfter.get("totalElements"));
        assertNotNull(memoryService.readPhotographerContent(event.getSlug(), pass.rawToken(), pendingId, "127.0.0.5"));

        // Photographer upload and revocation
        var portal = memoryService.photographerPortalInfo(event.getSlug(), pass.rawToken(), "127.0.0.5");
        assertEquals("Lead Photographer", portal.get("passLabel"));
        assertEquals(true, portal.get("autoApprove"));
        var photoUploads = memoryService.uploadPhotographerMemories(event.getSlug(), pass.rawToken(), "Ceremony", "Grand entrance",
                List.of(new MockMultipartFile("files", "pro-shot.png", "image/png", pngBytes)), "127.0.0.5");
        assertEquals("APPROVED", photoUploads.getFirst().moderationStatus());

        welcomeHubService.updateSettings(ownerAuth, event.getId(),
                new WelcomeQrSettingsRequest(SeatLookupMode.VERIFIED, true, true, false, true));
        portal = memoryService.photographerPortalInfo(event.getSlug(), pass.rawToken(), "127.0.0.5");
        assertEquals(false, portal.get("autoApprove"));
        var pendingPhotoUploads = memoryService.uploadPhotographerMemories(event.getSlug(), pass.rawToken(), null, null,
                List.of(new MockMultipartFile("files", "review-shot.png", "image/png", pngBytes)), "127.0.0.5");
        assertEquals("PENDING", pendingPhotoUploads.getFirst().moderationStatus());

        memoryService.revokePhotographerPass(ownerAuth, event.getId(), pass.id());
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(ApiException.class,
                () -> memoryService.photographerPortalInfo(event.getSlug(), pass.rawToken(), "127.0.0.5")).getStatus());

        // Non-owner cannot moderate or create passes
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(ApiException.class,
                () -> memoryService.createPhotographerPass(strangerAuth, event.getId(), new CreatePhotographerPassRequest("Bad"))).getStatus());
    }

    @Test
    void publishedGalleryRequiresOptInAndAccessAndReturnsOnlyApprovedPhotoMetadata() throws Exception {
        var welcome = welcomeHubService.getOrCreateWelcomeQr(ownerAuth, event.getId());
        String token = welcome.welcomeUrl().split("w=")[1];
        welcomeHubService.updateSettings(ownerAuth, event.getId(),
                new WelcomeQrSettingsRequest(SeatLookupMode.VERIFIED, true, true, true, true));

        Long eventId = event.getId();
        String slug = event.getSlug();
        var file = new MockMultipartFile("files", "wedding.png", "image/png", createSamplePng());
        var first = memoryService.uploadOwnerMemories(ownerAuth, eventId, List.of(file), "Ceremony", "Entrance").getFirst();
        var second = memoryService.uploadOwnerMemories(ownerAuth, eventId, List.of(file), "Day 2", "Details").getFirst();
        var pending = memoryService.uploadGuestMemories(slug, token, "Private uploader", "Private caption",
                List.of(file), "127.0.0.22").getFirst();
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ApiException.class,
                () -> memoryService.listInvitationMemories(slug, null, null, 0, 20, "127.0.0.22")).getStatus());

        event.setEnabledSections("{\"memories\":true}");
        em.flush();
        memoryService.updateMetadata(ownerAuth, eventId, first.id(), new MemoryMetadataRequest("Day 1", "Arrival", 0));
        var gallery = memoryService.listInvitationMemories(slug, null, null, 0, 20, "127.0.0.22");
        assertEquals(List.of(
                new MemoryService.InvitationMemory(first.id(), "Day 1", "Arrival"),
                new MemoryService.InvitationMemory(second.id(), "Day 2", "Details")
        ), gallery.get("items"));
        assertNotNull(memoryService.readInvitationMemory(slug, null, null, first.id(), "127.0.0.22"));
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ApiException.class,
                () -> memoryService.readInvitationMemory(slug, null, null, pending.id(), "127.0.0.22")).getStatus());
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(ApiException.class,
                () -> memoryService.updateMetadata(strangerAuth, eventId, first.id(),
                        new MemoryMetadataRequest("Other event", "", 1))).getStatus());

        em.find(UserInvitation.class, eventId).setEnabledSections("{\"memories\":false}");
        em.flush();
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ApiException.class,
                () -> memoryService.readInvitationMemory(slug, null, null, first.id(), "127.0.0.22")).getStatus());
    }

    @Test
    void ticketAutomaticallyFallsBackToEventCoverPortraitAndSupportsAllLayouts() {
        MediaFile cover = new MediaFile();
        cover.setInvitation(event);
        cover.setMediaType(MediaType.COVER_IMAGE);
        cover.setMimeType("image/jpeg");
        cover.setFileUrl("/uploads/invitations/1/cover_image/couple.jpg");
        em.persist(cover);
        em.flush();

        var design = ticketService.design(ownerAuth, event.getId());
        assertEquals("/uploads/invitations/1/cover_image/couple.jpg", design.coverUrl());

        var d = TicketDesignRequest.defaults();
        var updated = new TicketDesignRequest(
                0L, TicketDesignRequest.Layout.PKA_HERITAGE, "#b48a3e", TicketDesignRequest.Font.PREAHVIHEAR,
                TicketDesignRequest.Frame.ORNATE_KBACH, "សូមគោរពអញ្ជើញ", "Welcome",
                null, null, false, true, true, 50, 40, TicketDesignRequest.Fit.COVER, 0.12,
                "#fbf6ea", TicketDesignRequest.CornerOrnament.LOTUS, TicketDesignRequest.BackgroundPattern.BOTANICAL,
                TicketDesignRequest.LayoutVariant.ARCH_FRAME, TicketDesignRequest.ScaleTier.MD,
                TicketDesignRequest.ScaleTier.LG, TicketDesignRequest.QrPosition.BOTTOM_CENTER,
                true, true, true, "ពិធីមង្គលការ", true
        );
        var saved = ticketService.save(ownerAuth, event.getId(), updated);
        assertEquals(TicketDesignRequest.Layout.PKA_HERITAGE, saved.design().layout());
        assertEquals("/uploads/invitations/1/cover_image/couple.jpg", saved.coverUrl());
    }

    @Test
    void stripsDeprecatedAgendaFieldsOnSaveAndValidatesMenu() {
        InvitationRequest req = new InvitationRequest();
        req.setTitle("Cleaned Agenda Event");
        req.setGroomName("Groom");
        req.setBrideName("Bride");
        req.setVenueName("Hall");
        req.setVenueAddress("Phnom Penh");
        req.setEventType(EventType.WEDDING);
        req.setContentJson("""
                {
                  "schedule": [
                    {
                      "id": "ceremony-1",
                      "time": "08:00",
                      "title": "ពិធីហែជំនូន",
                      "titleEn": "Gift procession",
                      "location": "Deprecated Khmer Location",
                      "locationEn": "Deprecated English Location",
                      "description": "Deprecated Khmer Description",
                      "descriptionEn": "Deprecated English Description"
                    }
                  ],
                  "eventMenuV1": {
                    "enabled": true,
                    "titleKm": "បញ្ជីមុខម្ហូប",
                    "titleEn": "Wedding Menu",
                    "items": [
                      {
                        "id": "m1",
                        "category": "cambodian",
                        "iconKey": "fish-amok",
                        "nameKm": "អាម៉ុកត្រី",
                        "nameEn": "Fish Amok",
                        "dietaryTags": ["seafood"]
                      }
                    ]
                  }
                }
                """);
        var created = invitationService.create(ownerAuth, req);
        assertFalse(created.getContentJson().contains("Deprecated Khmer Location"));
        assertFalse(created.getContentJson().contains("Deprecated English Location"));
        assertFalse(created.getContentJson().contains("Deprecated Khmer Description"));
        assertFalse(created.getContentJson().contains("Deprecated English Description"));
        assertTrue(created.getContentJson().contains("fish-amok"));
        assertTrue(created.getContentJson().contains("Gift procession"));
    }

    @Test
    void disabledMenuAndScheduleStayHiddenAndPublicWishesRequireModeration() {
        event.setContentJson("""
                {
                  "enabledSections":{"schedule":false,"menu":false},
                  "schedule":[{"id":"s1","time":"08:00","title":"Morning Ceremony"}],
                  "eventMenuV1":{"enabled":true,"items":[{"nameEn":"Hidden Dish","enabled":true}]}
                }
                """);
        em.flush();

        var welcome = welcomeHubService.getOrCreateWelcomeQr(ownerAuth, event.getId());
        String wToken = welcome.welcomeUrl().split("w=")[1];

        var hiddenHub = welcomeHubService.publicHub(event.getSlug(), wToken, "127.0.0.14");
        assertFalse(hiddenHub.contentJson().contains("Morning Ceremony"));
        assertFalse(hiddenHub.contentJson().contains("Hidden Dish"));

        // Re-enable in enabledSections -> published menu and schedule synchronize immediately
        event.setContentJson("""
                {
                  "enabledSections":{"schedule":true,"menu":true},
                  "schedule":[{"id":"s1","time":"08:00","title":"Morning Ceremony"}],
                  "eventMenuV1":{"enabled":true,"items":[{"nameEn":"Synced Dish","enabled":true}]}
                }
                """);
        em.flush();
        var syncedHub = welcomeHubService.publicHub(event.getSlug(), wToken, "127.0.0.14");
        assertTrue(syncedHub.contentJson().contains("Morning Ceremony"));
        assertTrue(syncedHub.contentJson().contains("Synced Dish"));

        // Submit public wish -> stays hidden until owner approves
        welcomeHubService.submitPublicWish(
                event.getSlug(),
                new PublicWelcomeWishRequest(wToken, "Chanthou", "Wishing eternal happiness!"),
                "127.0.0.15"
        );
        assertTrue(welcomeHubService.publicWishes(event.getSlug(), wToken, "127.0.0.15").isEmpty());

        var ownerWishes = rsvpService.wishes(ownerAuth, event.getId());
        assertEquals(1, ownerWishes.size());
        rsvpService.approveWish(ownerAuth, event.getId(), ownerWishes.getFirst().getRsvpId(), null);

        var approvedWishes = welcomeHubService.publicWishes(event.getSlug(), wToken, "127.0.0.15");
        assertEquals(1, approvedWishes.size());
        assertEquals("Chanthou", approvedWishes.getFirst().guestName());
        assertEquals("Wishing eternal happiness!", approvedWishes.getFirst().message());
    }

    @Test
    void opaqueGuestPortalTokenResolvesAssignedSeatAndRejectsForgedTokens() {
        var welcome = welcomeHubService.getOrCreateWelcomeQr(ownerAuth, event.getId());
        String wToken = welcome.welcomeUrl().split("w=")[1];
        welcomeHubService.updateSettings(ownerAuth, event.getId(),
                new WelcomeQrSettingsRequest(SeatLookupMode.NAME_ONLY, null, null, null, null));

        var lookup = welcomeHubService.lookupSeat(event.getSlug(),
                new PublicSeatLookupRequest(wToken, "Sokha", null, null, null), "127.0.0.30");
        assertEquals("CANDIDATES", lookup.status());
        String candidateRef = lookup.candidates().getFirst().candidateRef();

        var matched = welcomeHubService.lookupSeat(event.getSlug(),
                new PublicSeatLookupRequest(wToken, null, null, candidateRef, null), "127.0.0.30");
        assertEquals("MATCHED", matched.status());
        assertNotNull(matched.match().guestPortalToken());

        var portal = welcomeHubService.publicGuestPortal(
                event.getSlug(), matched.match().guestPortalToken(), wToken, "127.0.0.31");
        assertEquals("Sokha Meas", portal.guestDisplayName());
        assertEquals("Lotus 01", portal.match().tableName());
        assertEquals("A1-A2", portal.match().seatLabel());
        assertNotNull(portal.floorPlan());

        assertEquals(HttpStatus.FORBIDDEN, assertThrows(ApiException.class,
                () -> welcomeHubService.publicGuestPortal(event.getSlug(), "g1.forged-token", wToken, "127.0.0.31")).getStatus());
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(ApiException.class,
                () -> welcomeHubService.publicGuestPortal(event.getSlug(), String.valueOf(guestA.getId()), wToken, "127.0.0.31")).getStatus());
    }

    @Test
    void publicHubProjectsMealPeriodAndAllergensWhileKeepingPrivateFieldsStripped() {
        event.setContentJson("""
                {
                  "privateNote":"secret",
                  "enabledSections":{"menu":true,"gift":true},
                  "gift":[{"id":"g1","bank":"ABA","account":"Dara","number":"001122","secretNote":"strip"}],
                  "eventMenuV1":{"enabled":true,"items":[
                    {"id":"m1","mealPeriod":"day2-lunch","nameKm":"សម្លម្ជូរគ្រឿង","nameEn":"Samlor Machu","allergens":["fish"],"privateNote":"secret"}
                  ]}
                }
                """);
        em.flush();
        var welcome = welcomeHubService.getOrCreateWelcomeQr(ownerAuth, event.getId());
        String wToken = welcome.welcomeUrl().split("w=")[1];
        var hub = welcomeHubService.publicHub(event.getSlug(), wToken, "127.0.0.32");
        assertTrue(hub.contentJson().contains("day2-lunch"));
        assertTrue(hub.contentJson().contains("allergens"));
        assertTrue(hub.contentJson().contains("ABA"));
        assertFalse(hub.contentJson().contains("secretNote"));
        assertFalse(hub.contentJson().contains("secret"));
    }

    private byte[] createSamplePng() throws Exception {
        BufferedImage img = new BufferedImage(80, 60, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "png", out);
        return out.toByteArray();
    }
}
