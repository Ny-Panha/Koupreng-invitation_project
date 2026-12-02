package com.koupreng.backend.telegram.application;

import com.koupreng.backend.notification.domain.Notification;
import com.koupreng.backend.telegram.infrastructure.TelegramExperienceProperties;
import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import tools.jackson.databind.json.JsonMapper;

/** Localizes at dispatch, so switching language also affects already queued messages. */
@Service
public class TelegramDeliveryPresentation {
    private final JdbcClient jdbc;
    private final TelegramCatalog catalog;
    private final TelegramPreferences preferences;
    private final TelegramExperienceProperties config;
    private final String groupLocale;
    private final JsonMapper mapper=JsonMapper.builder().build();
    public TelegramDeliveryPresentation(JdbcClient jdbc,TelegramCatalog catalog,TelegramPreferences preferences,
            TelegramExperienceProperties config,@Value("${TELEGRAM_GROUP_LOCALE:en}")String groupLocale){
        this.jdbc=jdbc;this.catalog=catalog;this.preferences=preferences;this.config=config;this.groupLocale=TelegramCatalog.locale(groupLocale);
    }
    public boolean enabled(){return config.enabled();}
    public void enqueue(long userId,String key,String template,Map<String,?> args){
        if(!preferences.enabled(userId,template))return;
        String locale=preferences.account(userId).locale();
        jdbc.sql("""
                INSERT INTO notifications (user_id,recipient_telegram_id,payment_delivery_key,channel,status,type,title,message,
                    telegram_template_key,telegram_template_args,next_delivery_at,delivery_attempts,created_at,updated_at)
                SELECT l.user_id,l.telegram_user_id,?,'TELEGRAM','PENDING','SYSTEM_ALERT',?,?,?,CAST(? AS JSON),UTC_TIMESTAMP(6),0,UTC_TIMESTAMP(6),UTC_TIMESTAMP(6)
                FROM telegram_owner_links l JOIN users u ON u.user_id=l.user_id
                WHERE l.user_id=? AND l.telegram_user_id IS NOT NULL AND u.status='ACTIVE' AND u.deleted=FALSE
                ON DUPLICATE KEY UPDATE payment_delivery_key=notifications.payment_delivery_key
                """).param("owner:"+key).param(catalog.text(locale,"notification."+template+".title"))
                .param(TelegramVisuals.plain(body(locale,template,args))).param(template).param(mapper.writeValueAsString(args)).param(userId).update();
    }
    public record Result(boolean allowed,Instant deferredUntil,String text,boolean html,Map<String,Object> replyMarkup) {
        public Result(boolean allowed,Instant deferredUntil,String text){this(allowed,deferredUntil,text,false,Map.of());}
    }
    public Result render(Notification n,Instant now){
        if(!enabled())return new Result(true,null,n.getTitle()+"\n\n"+n.getMessage());
        String key=Objects.toString(n.getPaymentDeliveryKey(),"");
        if(key.startsWith("owner:guest-reminder:")){
            String locale=preferences.locale("USER",Long.parseLong(n.getRecipientTelegramId()),null);
            return new Result(true,null,"<b>"+TelegramVisuals.escape(catalog.text(locale,"notification.guest.title"))+"</b>\n\n"+catalog.text(locale,"notification.guest.body"),true,Map.of());
        }
        if(n.getTelegramTemplateKey()==null) return new Result(true,null,n.getTitle()+"\n\n"+n.getMessage());
        String template=n.getTelegramTemplateKey();
        String locale=groupLocale;
        if(key.startsWith("owner:") && n.getUser()!=null){
            long userId=n.getUser().getId();
            if(!preferences.enabled(userId,template))return new Result(false,null,"");
            var p=preferences.account(userId);locale=p.locale();
            Instant deferred=quietUntil(p,now);
            if(deferred!=null)return new Result(true,deferred,"");
        }
        @SuppressWarnings("unchecked") Map<String,Object> args=mapper.readValue(n.getTelegramTemplateArgs(),Map.class);
        if(key.startsWith("owner:") && args.get("eventId") instanceof Number eventId){
            var current=jdbc.sql("""
                    SELECT event_date,CASE WHEN JSON_VALID(content_json) THEN JSON_UNQUOTE(JSON_EXTRACT(content_json,'$.eventTimezone')) END
                    FROM invitations WHERE invitation_id=? AND user_id=? AND deleted=FALSE AND status='PUBLISHED' AND moderation_status='ACTIVE'
                    """).param(eventId.longValue()).param(n.getUser().getId()).query((rs,row)->new Event(rs.getObject(1,LocalDate.class),rs.getString(2))).optional();
            if(current.isEmpty())return new Result(false,null,"");
            ZoneId zone = eventZone(current.get().timezone());
            LocalDate today=now.atZone(zone).toLocalDate();
            if(template.equals("countdown") && (!current.get().date().toString().equals(Objects.toString(args.get("date")))
                    || !Objects.toString(args.get("days")).equals(Long.toString(java.time.temporal.ChronoUnit.DAYS.between(today,current.get().date())))))return new Result(false,null,"");
            if(template.equals("daily") && !Objects.toString(args.get("date")).equals(today.toString()))return new Result(false,null,"");
        }
        return new Result(true,null,"<b>"+TelegramVisuals.escape(catalog.text(locale,"notification."+template+".title"))+"</b>\n\n"+body(locale,template,args),true,buttons(n,locale,template,args));
    }
    private static ZoneId eventZone(String timezone) {
        try {
            return ZoneId.of(Objects.requireNonNullElse(timezone, "Asia/Phnom_Penh"));
        } catch (DateTimeException invalidLegacyTimezone) {
            return ZoneId.of("Asia/Phnom_Penh");
        }
    }

    private record Event(LocalDate date,String timezone) {}
    public String body(String locale,String template,Map<String,?> original){
        var args=new HashMap<String,Object>(original);
        if(args.get("status")!=null)args.put("status",catalog.label(locale,"status."+catalog.contract().path("statusMap").path(args.get("status").toString()).asString("unknown")));
        if(args.get("date")!=null && args.get("date").toString().matches("\\d{4}-\\d{2}-\\d{2}"))
            args.put("date",TelegramVisuals.date(locale,args.get("date").toString(),"Asia/Phnom_Penh"));
        String key="notification."+template+".body";
        if((template.equals("rsvp") && "1".equals(Objects.toString(args.get("count")))) || (template.equals("countdown")&&"1".equals(Objects.toString(args.get("days")))))key+=".one";
        for(String name:List.of("count","days","total","yes","no","pending","maybe","expected"))
            if(args.containsKey(name))args.put(name,TelegramVisuals.count(locale,args.get(name)));
        args.replaceAll((name,value)->TelegramVisuals.escape(value));
        return catalog.format(locale,key,args);
    }
    private Map<String,Object> buttons(Notification notification,String locale,String template,Map<String,?> args){
        boolean owner=notification.getPaymentDeliveryKey().startsWith("owner:");
        String url="",label="notification.action.details";
        boolean webApp=false;
        if(owner && config.miniEnabled() && config.userMiniUrl().startsWith("https://") && notification.getRecipientTelegramId().matches("[1-9][0-9]*")){
            String screen=template.equals("daily")||template.equals("rsvp")?"rsvp":template.equals("payment")?"payments":"event";
            url=config.userMiniUrl()+(config.userMiniUrl().contains("?")?"&":"?")+"screen="+screen;
            if(args.get("eventId") instanceof Number id)url+="&eventId="+id.longValue();
            label=screen.equals("rsvp")?"notification.action.rsvp":screen.equals("payments")?"notification.action.payment":"notification.action.event";
            webApp=true;
        }else if(!owner && config.adminSiteUrl().startsWith("https://")){
            url=config.adminSiteUrl().replaceAll("/+$","")+"/payments";label="notification.action.admin";
        }else if(owner && Objects.toString(args.get("link"),"").startsWith("https://"))url=args.get("link").toString();
        if(url.isEmpty())return Map.of();
        Map<String,Object> button=webApp?Map.of("text",catalog.text(locale,label),"web_app",Map.of("url",url)):Map.of("text",catalog.text(locale,label),"url",url);
        return Map.of("inline_keyboard",List.of(List.of(button)));
    }
    public static Instant quietUntil(TelegramPreferences.Preferences p,Instant now){
        if(p.quietStart()==null||p.quietEnd()==null)return null;
        var local=now.atZone(ZoneId.of(p.timezone()));var time=local.toLocalTime();
        boolean overnight=p.quietStart().isAfter(p.quietEnd());
        boolean quiet=overnight ? !time.isBefore(p.quietStart()) || time.isBefore(p.quietEnd()) : !time.isBefore(p.quietStart()) && time.isBefore(p.quietEnd());
        if(!quiet)return null;
        LocalDate end=local.toLocalDate();if(overnight&&!time.isBefore(p.quietStart()))end=end.plusDays(1);
        return end.atTime(p.quietEnd()).atZone(local.getZone()).toInstant();
    }
    public void annotateAdmin(Notification n,String reference,String status,String amount){
        if(!enabled())return;
        n.setTelegramTemplateKey("admin");n.setTelegramTemplateArgs(mapper.writeValueAsString(Map.of("reference",Objects.toString(reference,"—"),"status",status,
                "amount",Objects.toString(amount,"—"),"nextAction",catalog.text(groupLocale,Set.of("ACTIVE","PAID","VERIFIED").contains(status)?"payment.confirmedNext":"payment.bankReview"))));
    }
}
