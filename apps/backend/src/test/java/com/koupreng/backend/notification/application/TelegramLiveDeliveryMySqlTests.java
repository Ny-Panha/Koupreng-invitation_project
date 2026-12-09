package com.koupreng.backend.notification.application;

import static org.junit.jupiter.api.Assertions.*;

import com.koupreng.backend.guest.domain.Guest;
import com.koupreng.backend.guest.infrastructure.persistence.GuestRepository;
import com.koupreng.backend.invitation.domain.InvitationStatus;
import com.koupreng.backend.invitation.domain.UserInvitation;
import com.koupreng.backend.invitation.infrastructure.persistence.UserInvitationRepository;
import com.koupreng.backend.notification.domain.NotificationStatus;
import com.koupreng.backend.notification.infrastructure.PaymentNotificationDispatcher;
import com.koupreng.backend.notification.infrastructure.TelegramUserBotProperties;
import com.koupreng.backend.notification.infrastructure.persistence.NotificationRepository;
import com.koupreng.backend.notification.infrastructure.persistence.TelegramGuestReminderRepository;
import com.koupreng.backend.notification.infrastructure.persistence.TelegramOwnerRepository;
import com.koupreng.backend.rsvp.domain.Rsvp;
import com.koupreng.backend.rsvp.domain.RsvpStatus;
import com.koupreng.backend.rsvp.infrastructure.persistence.RsvpRepository;
import com.koupreng.backend.shared.config.AppProperties;
import com.koupreng.backend.subscription.domain.Subscription;
import com.koupreng.backend.subscription.infrastructure.persistence.SubscriptionPackageRepository;
import com.koupreng.backend.user.infrastructure.persistence.AppUserRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.scheduling.annotation.ScheduledAnnotationBeanPostProcessor;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Opt-in live delivery of clearly labelled fixtures, never against an application database. */
@SpringBootTest
@ActiveProfiles("test")
@EnabledIfEnvironmentVariable(named = "RUN_TELEGRAM_LIVE_TESTS", matches = "true")
class TelegramLiveDeliveryMySqlTests {
    @Autowired TelegramOwnerRepository owners;
    @Autowired TelegramGuestReminderRepository reminders;
    @Autowired AppUserRepository users;
    @Autowired UserInvitationRepository invitations;
    @Autowired GuestRepository guests;
    @Autowired RsvpRepository rsvps;
    @Autowired NotificationRepository notifications;
    @Autowired SubscriptionPackageRepository packages;
    @Autowired TelegramOwnerNotifications notices;
    @Autowired PaymentNotificationService paymentNotices;
    @Autowired PaymentNotificationDispatcher dispatcher;
    @Autowired TelegramUserBotProperties bot;
    @Autowired AppProperties app;
    @Autowired PlatformTransactionManager transactions;
    @Autowired ScheduledAnnotationBeanPostProcessor schedules;

    @DynamicPropertySource
    static void configuration(DynamicPropertyRegistry registry) {
        String database = required("FLYWAY_TEST_DB_URL");
        if (!database.matches("jdbc:mysql://127\\.0\\.0\\.1:3306/koupreng_telegram_qa_[a-f0-9]{32}\\?.*")) {
            throw new IllegalStateException("Live tests require an owned disposable loopback QA schema");
        }
        registry.add("spring.datasource.url", () -> database);
        registry.add("spring.datasource.username", () -> required("FLYWAY_TEST_DB_USERNAME"));
        registry.add("spring.datasource.password", () -> required("FLYWAY_TEST_DB_PASSWORD"));
        registry.add("spring.datasource.driver-class-name", () -> "com.mysql.cj.jdbc.Driver");
        registry.add("spring.flyway.enabled", () -> true);
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        registry.add("spring.jpa.properties.hibernate.boot.allow_jdbc_metadata_access", () -> true);
        registry.add("app.telegram.user.token", () -> required("TELEGRAM_BOT_TOKEN"));
        registry.add("app.telegram.user.username", () -> required("TELEGRAM_BOT_USERNAME"));
        registry.add("app.telegram.user.webhook-secret", () -> required("TELEGRAM_USER_WEBHOOK_SECRET"));
        registry.add("app.payment.subscription-payway-telegram-auto-settle-enabled", () -> false);
    }

    @Test
    void sevenAutomationCategoriesReachTheConsentingTestAccountAndGroup() {
        schedules.destroy(); // Exercise delivery explicitly, without competing background tasks.
        long chat = Long.parseLong(required("TELEGRAM_QA_CHAT_ID"));
        long userId = owners.activeOwner(chat).orElseThrow(() ->
                new IllegalStateException("Complete the real Telegram link handshake before live delivery"));
        var owner = users.findById(userId).orElseThrow();
        assertTrue(owner.getEmail().startsWith("telegram-qa-"), "Only the disposable QA owner may receive fixtures");
        var tx = new TransactionTemplate(transactions);
        String marker = "[KOUPRENG QA SIMULATED - NO BANK PAYMENT] ";
        var invitation = event(userId, 7);
        notices.published(invitation);
        var rsvp = new Rsvp();
        rsvp.setInvitation(invitation);
        rsvp.setResponseStatus(RsvpStatus.ATTENDING);
        rsvp.setAttendeeCount(2);
        rsvps.saveAndFlush(rsvp);
        notices.rsvp(rsvp);

        // Notification events only; no paid subscription or entitlement is created here.
        var simulated = new Subscription();
        simulated.setUser(owner);
        simulated.setSubscriptionPackage(packages.findAll().getFirst());
        simulated.setOrderCode("QA-SIMULATED-" + UUID.randomUUID().toString().substring(0, 8));
        simulated.setAmount(new BigDecimal("0.01"));
        simulated.setPaidAmount(new BigDecimal("0.01"));
        simulated.setCurrency("USD");
        simulated.setPayerName("QA SIMULATED");
        simulated.setPayerAccountLast3("000");
        simulated.setPaywayTransactionId("QA-SIMULATED-NOT-A-BANK-TRANSACTION");
        tx.executeWithoutResult(status -> {
            paymentNotices.subscriptionPending(simulated);
            paymentNotices.subscriptionConfirmed(simulated);
        });

        var zone = ZoneId.of("Asia/Phnom_Penh");
        var now = Instant.now();
        String time = now.plusSeconds(120).atZone(zone).toLocalTime()
                .format(java.time.format.DateTimeFormatter.ofPattern("HH:mm"));
        var schedule = new TelegramEventSchedule(bot, owners, guests, reminders, rsvps,
                app, transactions, time, true);
        for (int days : new int[] {7, 3, 1}) {
            var fixture = days == 7 ? invitation : event(userId, days);
            schedule.enqueue(upcoming(fixture), now.plusSeconds(180));
        }
        var guestEvent = event(userId, 1);
        var guest = new Guest();
        guest.setInvitation(guestEvent);
        guest.setGuestName("QA OPT-IN GUEST");
        guest.setInviteToken(UUID.randomUUID().toString());
        guests.saveAndFlush(guest);
        String digest = java.util.HexFormat.of().formatHex(new byte[32]);
        assertTrue(reminders.createChallenge(guestEvent.getSlug(), guest.getInviteToken(), digest, now.plusSeconds(300)));
        assertTrue(reminders.consumeChallenge(digest, chat, now));
        schedule.enqueue(upcoming(guestEvent), now.plusSeconds(180));

        var queued = notifications.findAllByOrderByCreatedAtDesc();
        assertEquals(15, queued.size(), "Publication, RSVP, payment, activation, countdowns, reports, guest reminder and group alerts");
        for (var notice : queued) {
            assertTrue(notice.getRecipientTelegramId().equals(Long.toString(chat))
                    || notice.getRecipientTelegramId().equals(required("TELEGRAM_ALLOWED_GROUP_IDS")));
            notice.setTitle(marker + notice.getTitle());
        }
        notifications.saveAllAndFlush(queued);
        dispatcher.dispatch();
        dispatcher.dispatch();
        var delivered = notifications.findAllByOrderByCreatedAtDesc();
        assertEquals(15, delivered.stream().filter(n -> n.getStatus() == NotificationStatus.SENT).count());
        assertEquals(4, delivered.stream().filter(n -> n.getPaymentDeliveryKey().startsWith("owner:countdown:")).count());
        assertEquals(4, delivered.stream().filter(n -> n.getPaymentDeliveryKey().startsWith("owner:rsvp-daily:")).count());
        // Re-dispatch does not resend successful notifications.
        dispatcher.dispatch();
        assertEquals(15, notifications.countByStatus(NotificationStatus.SENT));
        System.out.println("LIVE_TELEGRAM_RESULT: 7 automation categories; 15 labelled Telegram messages SENT; no bank payment");
    }

    private UserInvitation event(long userId, int days) {
        var event = new UserInvitation();
        event.setUser(users.findById(userId).orElseThrow());
        event.setTitle("KOUPRENG QA SIMULATED EVENT");
        event.setSlug("qa-telegram-" + UUID.randomUUID());
        event.setEventDate(LocalDate.now(ZoneId.of("Asia/Phnom_Penh")).plusDays(days));
        event.setStatus(InvitationStatus.PUBLISHED);
        return invitations.saveAndFlush(event);
    }

    private TelegramOwnerRepository.UpcomingInvitation upcoming(UserInvitation event) {
        return new TelegramOwnerRepository.UpcomingInvitation(event.getId(), event.getUser().getId(),
                event.getTitle(), event.getEventDate(), null, "Asia/Phnom_Penh");
    }

    private static String required(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) throw new IllegalStateException(name + " must be configured");
        return value;
    }
}
