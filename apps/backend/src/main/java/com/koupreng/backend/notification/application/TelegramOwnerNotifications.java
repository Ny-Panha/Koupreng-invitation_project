package com.koupreng.backend.notification.application;

import com.koupreng.backend.invitation.domain.UserInvitation;
import com.koupreng.backend.notification.infrastructure.TelegramUserBotProperties;
import com.koupreng.backend.notification.infrastructure.persistence.TelegramOwnerRepository;
import com.koupreng.backend.rsvp.domain.Rsvp;
import com.koupreng.backend.shared.config.AppProperties;
import com.koupreng.backend.subscription.domain.Subscription;
import com.koupreng.backend.payment.domain.TemplatePaymentOrder;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class TelegramOwnerNotifications {
    private final TelegramUserBotProperties bot;
    private final TelegramOwnerRepository owners;
    private final String baseUrl;
    @org.springframework.beans.factory.annotation.Autowired
    private com.koupreng.backend.telegram.application.TelegramDeliveryPresentation presentation;

    public TelegramOwnerNotifications(TelegramUserBotProperties bot, TelegramOwnerRepository owners, AppProperties app) {
        this.bot = bot;
        this.owners = owners;
        this.baseUrl = app.getInvitation().getPublicBaseUrl().replaceAll("/+$", "");
    }

    public void published(UserInvitation invitation) {
        if (!bot.enabled()) return;
        if(presentation!=null && presentation.enabled()) {
            presentation.enqueue(invitation.getUser().getId(),"published:"+invitation.getId(),"published",
                    java.util.Map.of("eventId",invitation.getId(),"event",invitation.getTitle(),"date",String.valueOf(invitation.getEventDate()),"link",eventLink(invitation)));return;
        }
        owners.enqueue(invitation.getUser().getId(), "published:" + invitation.getId(),
                "បានផ្សាយការអញ្ជើញ / Invitation published",
                invitation.getTitle() + "\n" + invitation.getEventDate() + "\n" + eventLink(invitation));
    }

    public void rsvp(Rsvp rsvp) {
        if (!bot.enabled()) return;
        var invitation = rsvp.getInvitation();
        if(presentation!=null && presentation.enabled()) {
            presentation.enqueue(invitation.getUser().getId(),"rsvp:"+rsvp.getId()+":"+UUID.randomUUID(),"rsvp",java.util.Map.of("eventId",invitation.getId(),"event",invitation.getTitle(),
                    "status",rsvp.getResponseStatus().name(),"count",rsvp.getAttendeeCount(),"link",eventLink(invitation)+"/rsvp"));return;
        }
        owners.enqueue(invitation.getUser().getId(), "rsvp:" + rsvp.getId() + ":" + UUID.randomUUID(),
                "ចម្លើយចូលរួម / RSVP updated",
                invitation.getTitle() + "\n" + rsvp.getResponseStatus() + " · " + rsvp.getAttendeeCount()
                        + "\n" + eventLink(invitation) + "/rsvp");
    }

    public void subscription(Subscription order, String stage, String title) {
        if (!bot.enabled()) return;
        if(presentation!=null && presentation.enabled()) {
            String status=switch(stage){case "activated"->"ACTIVE";case "matched"->"MATCHED_UNVERIFIED";case "review"->"REVIEW_REQUIRED";default->order.getPaymentStatus()==null?"PENDING":order.getPaymentStatus();};
            presentation.enqueue(order.getUser().getId(),"subscription:"+order.getOrderCode()+":"+stage,"payment",java.util.Map.of("reference",order.getOrderCode(),
                    "status",status,"amount",order.getCurrency()+" "+order.getAmount(),"link",baseUrl+"/telegram?screen=payments"));return;
        }
        owners.enqueue(order.getUser().getId(), "subscription:" + order.getOrderCode() + ":" + stage, title,
                order.getOrderCode() + " · " + order.getCurrency() + " " + order.getAmount()
                        + "\n" + baseUrl + "/app/payments");
    }

    public void templateConfirmed(TemplatePaymentOrder order) {
        if (!bot.enabled()) return;
        String key = "template-payment:" + order.getOrderCode() + ":paid";
        String amount = order.getCurrency() + " " + order.getPaidAmount();
        if (presentation != null && presentation.enabled()) {
            presentation.enqueue(order.getUser().getId(), key, "payment", java.util.Map.of(
                    "reference", order.getOrderCode(), "status", "PAID", "amount", amount,
                    "link", baseUrl + "/telegram?screen=payments"));
            return;
        }
        owners.enqueue(order.getUser().getId(), key, "បានផ្ទៀងផ្ទាត់ការទូទាត់ / Payment verified",
                order.getTemplateName() + "\n" + order.getOrderCode() + " · " + amount + "\n" + baseUrl + "/app/payments");
    }

    private String eventLink(UserInvitation invitation) {
        return baseUrl + "/app/events/" + invitation.getId();
    }
}
