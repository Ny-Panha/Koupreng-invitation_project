package com.koupreng.backend.telegram.application;

import static org.junit.jupiter.api.Assertions.*;
import com.koupreng.backend.notification.domain.Notification;
import com.koupreng.backend.notification.infrastructure.persistence.TelegramOwnerRepository;
import com.koupreng.backend.telegram.infrastructure.TelegramBotTransport;
import com.koupreng.backend.user.infrastructure.persistence.AppUserRepository;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.ScheduledAnnotationBeanPostProcessor;
import org.springframework.test.context.*;
import tools.jackson.databind.json.JsonMapper;

/** Actual API delivery of six explicitly synthetic previews. No payment or entitlement writes. */
@SpringBootTest @ActiveProfiles("test")
@EnabledIfEnvironmentVariable(named="RUN_TELEGRAM_RICH_PREVIEWS",matches="true")
class TelegramRichPreviewLiveMySqlTests {
    @Autowired JdbcClient jdbc;
    @Autowired TelegramOwnerRepository owners;
    @Autowired AppUserRepository users;
    @Autowired TelegramPreferences preferences;
    @Autowired TelegramDeliveryPresentation presentation;
    @Autowired TelegramNativeExperience nativeExperience;
    @Autowired TelegramBotTransport transport;
    @Autowired ScheduledAnnotationBeanPostProcessor schedules;
    @DynamicPropertySource static void config(DynamicPropertyRegistry r){
        String url=required("FLYWAY_TEST_DB_URL");if(!url.matches("jdbc:mysql://127\\.0\\.0\\.1:3306/koupreng_telegram_qa_[a-f0-9]{32}\\?.*"))throw new IllegalStateException("Owned QA database required");
        r.add("spring.datasource.url",()->url);r.add("spring.datasource.username",()->required("FLYWAY_TEST_DB_USERNAME"));r.add("spring.datasource.password",()->required("FLYWAY_TEST_DB_PASSWORD"));
        r.add("spring.datasource.driver-class-name",()->"com.mysql.cj.jdbc.Driver");r.add("spring.flyway.enabled",()->true);r.add("spring.jpa.hibernate.ddl-auto",()->"validate");
        r.add("spring.jpa.properties.hibernate.boot.allow_jdbc_metadata_access",()->true);r.add("spring.jpa.database-platform",()->"org.hibernate.dialect.MySQLDialect");
        r.add("app.telegram.experience.enabled",()->true);r.add("app.telegram.experience.mini-enabled",()->true);
        r.add("app.telegram.user.token",()->required("TELEGRAM_BOT_TOKEN"));r.add("app.telegram.user.username",()->required("TELEGRAM_BOT_USERNAME"));
        r.add("app.telegram.user.webhook-secret",()->required("TELEGRAM_USER_WEBHOOK_SECRET"));r.add("app.telegram.experience.admin-token",()->required("TELEGRAM_ADMIN_BOT_TOKEN"));
        r.add("app.telegram.experience.user-mini-url",()->required("TELEGRAM_USER_MINI_APP_URL"));r.add("app.telegram.experience.admin-mini-url",()->required("TELEGRAM_ADMIN_MINI_APP_URL"));
        r.add("app.payment.subscription-payway-telegram-auto-settle-enabled",()->false);
    }
    @ParameterizedTest @ValueSource(strings={"km","en"})
    void deliverCountdownDailyAndAdminOverviewPreviews(String locale){
        schedules.destroy();
        long chat=Long.parseLong(required("TELEGRAM_QA_CHAT_ID"));long userId=owners.activeOwner(chat).orElseThrow();var owner=users.findById(userId).orElseThrow();
        assertTrue(owner.getEmail().startsWith("telegram-qa-"),"Only the linked disposable QA owner may receive previews");
        var event=jdbc.sql("SELECT invitation_id,title,event_date FROM invitations WHERE user_id=? AND slug='qa-v71-published' AND status='PUBLISHED'")
                .param(userId).query((rs,n)->new Event(rs.getLong(1),rs.getString(2),rs.getObject(3,LocalDate.class))).single();
        assertTrue(event.title().startsWith("QA SIMULATED"));var original=preferences.account(userId);
        try{
            preferences.language("USER",chat,userId,locale);
            long days=java.time.temporal.ChronoUnit.DAYS.between(LocalDate.now(ZoneId.of("Asia/Phnom_Penh")),event.date());
            var countdown=Map.<String,Object>of("eventId",event.id(),"event",event.title(),"days",days,"date",event.date().toString(),"link","http://localhost:5173/app/events/"+event.id());
            sendPreview(owner,chat,"countdown",countdown);
            var daily=Map.<String,Object>of("eventId",event.id(),"event",event.title(),"date",LocalDate.now(ZoneId.of("Asia/Phnom_Penh")).toString(),"total",9,"yes",2,"no",1,"pending",5,"maybe",1,"expected",3,"link","http://localhost:5173/app/events/"+event.id()+"/rsvp");
            sendPreview(owner,chat,"daily",daily);
            var model=new LinkedHashMap<>(nativeExperience.composeForLinkedRecipient("ADMIN",chat,TelegramScreens.Query.home("ADMIN")));model.remove("method");
            assertTrue(transport.call(required("TELEGRAM_ADMIN_BOT_TOKEN"),"sendMessage",model),"Telegram must acknowledge the admin overview preview");
        }finally{preferences.save(userId,original);}
    }
    private void sendPreview(com.koupreng.backend.user.domain.AppUser owner,long chat,String template,Map<String,Object> args){
        var n=new Notification();n.setUser(owner);n.setRecipientTelegramId(Long.toString(chat));n.setPaymentDeliveryKey("owner:qa-rich-preview:"+template);
        n.setTelegramTemplateKey(template);n.setTelegramTemplateArgs(JsonMapper.builder().build().writeValueAsString(args));var result=presentation.render(n,Instant.now());
        assertTrue(result.allowed());assertTrue(result.html());assertFalse(result.text().contains("localhost"));
        var payload=new LinkedHashMap<String,Object>();payload.put("chat_id",chat);payload.put("text",result.text());payload.put("parse_mode","HTML");
        if(!result.replyMarkup().isEmpty())payload.put("reply_markup",result.replyMarkup());
        assertTrue(transport.call(required("TELEGRAM_BOT_TOKEN"),"sendMessage",payload),"Telegram must acknowledge the notification preview");
    }
    private record Event(long id,String title,LocalDate date){}
    private static String required(String name){String value=System.getenv(name);if(value==null||value.isBlank())throw new IllegalStateException(name+" is required");return value;}
}
