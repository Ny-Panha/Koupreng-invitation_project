package com.koupreng.backend.telegram.application;

import com.koupreng.backend.shared.config.AppProperties;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.telegram.infrastructure.TelegramExperienceProperties;
import com.koupreng.backend.template.application.TemplateCatalogService;
import java.time.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Permission-scoped read projections. No payment, publishing or entitlement mutation. */
@Service
public class TelegramScreens {
    public static final int PAGE_SIZE=6;
    private final JdbcClient jdbc;
    private final TelegramCatalog catalog;
    private final TelegramPreferences preferences;
    private final TemplateCatalogService templates;
    private final TelegramExperienceProperties config;
    private final String baseUrl;
    public TelegramScreens(JdbcClient jdbc, TelegramCatalog catalog, TelegramPreferences preferences,
            TemplateCatalogService templates, TelegramExperienceProperties config, AppProperties app) {
        this.jdbc=jdbc; this.catalog=catalog; this.preferences=preferences; this.templates=templates; this.config=config;
        this.baseUrl=app.getInvitation().getPublicBaseUrl().replaceAll("/+$", "");
    }
    public record Query(String screen, int page, long eventId, String ref, String search, String filter, String range) {
        public Query {
            screen=screen==null?"home":screen; page=Math.max(0,Math.min(1000,page)); eventId=Math.max(0,eventId);
            ref=ref==null?"":ref; search=search==null?"":search.strip(); filter=filter==null?"":filter;
            range=range==null?"last7":range;
            if (!screen.matches("[a-z]{1,20}") || ref.length()>100 || search.length()>100 || filter.length()>40
                    || !Set.of("today","yesterday","last7","last30").contains(range))
                throw new ApiException(HttpStatus.BAD_REQUEST,"Invalid screen request");
        }
        public static Query home(String context) { return new Query(context.equals("ADMIN")?"dashboard":"home",0,0,"","","","last7"); }
    }
    public record Row(String id, String title, String status, Map<String,String> fields, String action, long eventId, String image, String url) {}
    public record Screen(String context,String locale,String screen,String title,String description,boolean linked,
            Map<String,String> metrics,List<Row> rows,List<String> actions,int page,boolean hasNext,long eventId,
            TelegramPreferences.Preferences preferences,String handoff,String miniUrl,Instant refreshedAt) {}
    @Transactional(readOnly=true)
    public Screen load(String context, TelegramAccounts.Account account, long telegramId, Query q) {
        if (!config.enabled()) throw new ApiException(HttpStatus.NOT_FOUND,"Telegram experience unavailable");
        boolean admin=context.equals("ADMIN");
        if (!admin && !context.equals("USER")) throw forbidden();
        if (admin && (account==null || !account.role().equals("ADMIN"))
                && !Set.of("language","help").contains(q.screen())) {
            return denied(context,telegramId,"account.adminRequired");
        }
        Long userId=account==null?null:account.userId();
        String locale=preferences.locale(context,telegramId,userId);
        var actions=new ArrayList<String>();
        catalog.contract().path(admin?"adminActions":"userActions").forEach(n->actions.add(n.asString()));
        if (!actions.contains(q.screen()) && !Set.of("event","template","payment","guest").contains(q.screen())) throw forbidden();
        if (userId==null && !Set.of("home","templates","template","language","help","support").contains(q.screen()))
            return denied(context,telegramId,admin?"account.adminRequired":"account.unlinked");
        var rows=new ArrayList<Row>(); var metrics=new LinkedHashMap<String,String>();
        String description=catalog.text(locale,admin?"welcome.admin":"welcome.user");
        String handoff="";
        switch(q.screen()) {
            case "home", "dashboard", "stats", "reports" -> {
                if (userId!=null) {
                    summary(metrics,admin,userId,q.range());
                    rows.addAll(events(userId,admin,new Query("events",0,0,"","","PUBLISHED",q.range())));
                } else description=catalog.text(locale,"account.unlinked");
            }
            case "events" -> rows.addAll(events(userId,false,q));
            case "event" -> {
                ownedEvent(userId,q.eventId());
                rows.addAll(jdbc.sql("SELECT invitation_id,title,status,event_date,venue_name,slug,visibility FROM invitations WHERE invitation_id=? AND user_id=? AND deleted=FALSE")
                        .param(q.eventId()).param(userId).query((rs,n)->new Row(rs.getString(1),rs.getString(2),rs.getString(3),
                                fields("field.date",rs.getString(4),"field.venue",rs.getString(5)),"",q.eventId(),"",
                                "PUBLISHED".equals(rs.getString(3)) && "PUBLIC".equals(rs.getString(7)) ? baseUrl+"/i/"+rs.getString(6):"")).list());
                handoff=baseUrl+"/app/events/"+q.eventId();
            }
            case "templates", "template" -> {
                var values=templates.listActiveTemplates().stream().filter(t->t.getName().toLowerCase(Locale.ROOT).contains(q.search().toLowerCase(Locale.ROOT)))
                        .filter(t->q.filter().isEmpty() || String.valueOf(t.getCategory()).equalsIgnoreCase(q.filter())
                                || (t.isPremium()?"PREMIUM":"FREE").equals(q.filter()))
                        .filter(t->q.screen().equals("templates") || t.getId().toString().equals(q.ref())).skip((long)q.page()*PAGE_SIZE).limit(PAGE_SIZE+1).toList();
                for (var t:values) rows.add(new Row(t.getId().toString(),t.getName(),t.isPremium()?"PREMIUM":"FREE",
                        t.getCategory()==null?Map.of():Map.of("category",catalog.text(locale,"category."+t.getCategory().name())),"template",0,
                        t.getThumbnailUrl()==null||t.getThumbnailUrl().isBlank()?"":"/telegram/media/templates/"+t.getId(),""));
                description=catalog.text(locale,"payment.supportOnly");
            }
            case "guests", "rsvp", "guest" -> {
                if (q.eventId()==0) {
                    for(var row:events(userId,false,q)) rows.add(new Row(row.id(),row.title(),row.status(),row.fields(),q.screen(),Long.parseLong(row.id()),"",""));
                } else {
                    ownedEvent(userId,q.eventId());
                    rsvpMetrics(metrics,q.eventId());
                    rows.addAll(jdbc.sql("""
                            SELECT g.guest_id,g.guest_name,COALESCE(r.response_status,'PENDING') response_status,r.attendee_count,r.responded_at
                            FROM guests g LEFT JOIN rsvps r ON r.guest_id=g.guest_id AND r.invitation_id=g.invitation_id
                            WHERE g.invitation_id=? AND g.guest_name LIKE ? ESCAPE '!' AND (?='' OR COALESCE(r.response_status,'PENDING')=?)
                            ORDER BY g.guest_id DESC LIMIT ? OFFSET ?
                            """).param(q.eventId()).param(like(q.search())).param(q.filter()).param(q.filter()).param(PAGE_SIZE+1).param(q.page()*PAGE_SIZE)
                            .query((rs,n)->new Row(rs.getString(1),rs.getString(2),rs.getString(3),fields("metric.expected",rs.getString(4),"field.date",rs.getString(5)),"",q.eventId(),"","")).list());
                    handoff=baseUrl+"/app/events/"+q.eventId()+"/guests";
                }
            }
            case "subscription", "subscriptions" -> {
                rows.addAll(jdbc.sql("""
                        SELECT s.order_code,p.package_name,s.status,s.end_date,p.max_invitations,p.max_guests,s.is_active
                        FROM subscriptions s JOIN packages p ON p.package_id=s.package_id
                        WHERE (?=TRUE OR s.user_id=?) AND p.package_name LIKE ? ESCAPE '!'
                        ORDER BY s.is_active DESC,s.created_at DESC LIMIT ? OFFSET ?
                        """).param(admin).param(userId).param(like(q.search())).param(PAGE_SIZE+1).param(q.page()*PAGE_SIZE)
                        .query((rs,n)->new Row(Objects.toString(rs.getString(1),""),rs.getString(2),rs.getBoolean(7)?"ACTIVE":rs.getString(3),
                                fields("field.expires",rs.getString(4),"metric.events",rs.getString(5),"metric.guests",rs.getString(6)),"",0,"","")).list());
                description=catalog.text(locale,"payment.supportOnly");
            }
            case "payments", "payment", "pending", "review" -> {
                rows.addAll(payments(admin,userId,q)); description=catalog.text(locale,"payment.bankReview");
                if(admin) handoff=adminHandoff("payments");
            }
            case "transactions" -> {
                requireAdmin(admin);
                rows.addAll(jdbc.sql("""
                        SELECT transaction_id,order_code,outcome,amount,currency,approval_code,payer_last3,merchant_message_at
                        FROM payment_evidence WHERE transaction_id LIKE ? ESCAPE '!' AND (?='' OR outcome=?)
                        ORDER BY received_at DESC LIMIT ? OFFSET ?
                        """).param(like(q.search())).param(q.filter()).param(q.filter()).param(PAGE_SIZE+1).param(q.page()*PAGE_SIZE)
                        .query((rs,n)->new Row(rs.getString(1),rs.getString(1),rs.getString(3),fields("field.reference",rs.getString(2),
                                "field.amount",rs.getString(5)+" "+rs.getBigDecimal(4).toPlainString(),"field.apv",rs.getString(6),
                                "field.payer",rs.getString(7)==null?"":"***"+rs.getString(7),"field.date",rs.getString(8)),"",0,"","")).list());
                description=catalog.text(locale,"payment.bankReview"); handoff=adminHandoff("payments");
            }
            case "users" -> {
                requireAdmin(admin);
                rows.addAll(jdbc.sql("SELECT user_id,full_name,role,status,created_at FROM users WHERE deleted=FALSE AND full_name LIKE ? ESCAPE '!' ORDER BY user_id DESC LIMIT ? OFFSET ?")
                        .param(like(q.search())).param(PAGE_SIZE+1).param(q.page()*PAGE_SIZE).query((rs,n)->new Row(rs.getString(1),rs.getString(2),rs.getString(4),
                                fields("field.role",rs.getString(3),"field.date",rs.getString(5)),"",0,"","")).list());
                handoff=adminHandoff("users");
            }
            case "notifications", "alerts" -> {
                if(admin) requireAdmin(admin);
                rows.addAll(jdbc.sql("""
                        SELECT notification_id,title,status,channel,created_at FROM notifications
                        WHERE (?=TRUE OR user_id=?) AND (?=FALSE OR status='FAILED') AND title LIKE ? ESCAPE '!'
                        ORDER BY notification_id DESC LIMIT ? OFFSET ?
                        """).param(admin).param(userId).param(admin).param(like(q.search())).param(PAGE_SIZE+1).param(q.page()*PAGE_SIZE)
                        .query((rs,n)->new Row(rs.getString(1),rs.getString(2),rs.getString(3),fields("field.delivery",rs.getString(4),"field.date",rs.getString(5)),"",0,"","")).list());
                description=catalog.text(locale,"settings.consent");
            }
            case "health", "security" -> {
                requireAdmin(admin);
                metrics.put("metric.queue",count("SELECT COUNT(*) FROM notifications WHERE status='PENDING'"));
                metrics.put("metric.failures",count("SELECT COUNT(*) FROM notifications WHERE status='FAILED'"));
                rows.add(new Row("backend",catalog.text(locale,"health"),"ACTIVE",fields("field.date",Instant.now().toString()),"",0,"",""));
                description=catalog.text(locale,"status.unknown")+" · Telegram / worker / PayWay";
                handoff=adminHandoff("system-logs");
            }
            case "profile" -> rows.add(new Row(Long.toString(userId),account.name(),"ACTIVE",fields("field.role",account.role()),"",0,"",""));
            case "settings" -> description=catalog.text(locale,"settings.consent");
            case "language" -> description=catalog.text(locale,"language.choose");
            case "help" -> description=catalog.text(locale,admin?"help.admin":"help.user");
            case "support" -> { description=catalog.text(locale,"support.body"); handoff=baseUrl+"/contact"; }
            default -> throw forbidden();
        }
        boolean next=rows.size()>PAGE_SIZE;
        if(next) rows=new ArrayList<>(rows.subList(0,PAGE_SIZE));
        return new Screen(context,locale,q.screen(),catalog.text(locale,q.screen()),description,userId!=null,metrics,List.copyOf(rows),
                List.copyOf(actions),q.page(),next,q.eventId(),userId==null?null:preferences.account(userId),handoff,
                config.miniEnabled()?config.miniUrl(context):"",Instant.now());
    }
    private Screen denied(String context,long telegramId,String reason) {
        String locale=preferences.locale(context,telegramId,null);
        return new Screen(context,locale,context.equals("ADMIN")?"dashboard":"home",catalog.text(locale,context.equals("ADMIN")?"brand.admin":"brand.user"),catalog.text(locale,reason),false,
                Map.of(),List.of(),context.equals("ADMIN")?List.of("language","help"):List.of("templates","language","help","support"),0,false,0,null,
                context.equals("ADMIN")?config.adminSiteUrl().replaceAll("/+$","")+"/login":baseUrl+"/app/notifications",config.miniEnabled()?config.miniUrl(context):"",Instant.now());
    }
    private List<Row> events(long userId,boolean admin,Query q) {
        return jdbc.sql("""
                SELECT invitation_id,title,status,event_date,venue_name FROM invitations
                WHERE deleted=FALSE AND (?=TRUE OR user_id=?) AND title LIKE ? ESCAPE '!' AND (?='' OR status=?)
                ORDER BY CASE WHEN event_date>=CURRENT_DATE THEN 0 ELSE 1 END,
                    CASE WHEN event_date>=CURRENT_DATE THEN event_date END ASC,event_date DESC,invitation_id DESC LIMIT ? OFFSET ?
                """).param(admin).param(userId).param(like(q.search())).param(q.filter()).param(q.filter()).param(PAGE_SIZE+1).param(q.page()*PAGE_SIZE)
                .query((rs,n)->new Row(rs.getString(1),rs.getString(2),rs.getString(3),fields("field.date",rs.getString(4),"field.venue",rs.getString(5)),
                        admin?"":"event",rs.getLong(1),"","")).list();
    }
    public void ownedEvent(long userId,long id) {
        if (jdbc.sql("SELECT COUNT(*) FROM invitations WHERE invitation_id=? AND user_id=? AND deleted=FALSE AND moderation_status='ACTIVE'")
                .param(id).param(userId).query(Long.class).single()!=1) throw new ApiException(HttpStatus.NOT_FOUND,"Event unavailable");
    }
    private List<Row> payments(boolean admin,long userId,Query q) {
        String status=q.screen().equals("pending")?"PENDING":q.screen().equals("review")?"PAID_PENDING_REVIEW":q.filter();
        return jdbc.sql("""
                SELECT * FROM (
                  SELECT order_code,user_id,template_name item,status,amount,currency,created_at,payway_transaction_id trx,paid_at FROM template_payment_orders
                  UNION ALL
                  SELECT s.order_code,s.user_id,p.package_name,s.payment_status,s.amount,s.currency,s.created_at,s.payway_transaction_id,s.paid_at
                  FROM subscriptions s JOIN packages p ON p.package_id=s.package_id
                ) orders WHERE (?=TRUE OR user_id=?) AND order_code LIKE ? ESCAPE '!' AND (?='' OR status=?) AND (?='' OR order_code=?)
                ORDER BY created_at DESC LIMIT ? OFFSET ?
                """).param(admin).param(userId).param(like(q.search())).param(status).param(status).param(q.ref()).param(q.ref())
                .param(PAGE_SIZE+1).param(q.page()*PAGE_SIZE).query((rs,n)->new Row(rs.getString("order_code"),rs.getString("item"),rs.getString("status"),
                        fields("field.reference",rs.getString("order_code"),"field.amount",rs.getString("currency")+" "+rs.getBigDecimal("amount").toPlainString(),
                                "field.date",rs.getString("created_at"),"field.transaction",admin?rs.getString("trx"):null),
                        "payment",0,"","")).list();
    }
    private void summary(Map<String,String> metrics,boolean admin,long userId,String range) {
        metrics.put("metric.events",scalar("SELECT COUNT(*) FROM invitations WHERE deleted=FALSE AND (?=TRUE OR user_id=?)",admin,userId));
        metrics.put("metric.published",scalar("SELECT COUNT(*) FROM invitations WHERE deleted=FALSE AND status='PUBLISHED' AND (?=TRUE OR user_id=?)",admin,userId));
        metrics.put("metric.guests",scalar("SELECT COUNT(*) FROM guests g JOIN invitations i ON i.invitation_id=g.invitation_id WHERE i.deleted=FALSE AND (?=TRUE OR i.user_id=?)",admin,userId));
        if(admin) {
            metrics.put("metric.users",count("SELECT COUNT(*) FROM users WHERE deleted=FALSE"));
            metrics.put("metric.activePlans",count("SELECT COUNT(*) FROM subscriptions WHERE is_active=TRUE AND end_date>UTC_TIMESTAMP(6)"));
            metrics.put("metric.queue",count("SELECT COUNT(*) FROM notifications WHERE status='PENDING'"));
            LocalDate today=LocalDate.now(ZoneId.of("Asia/Phnom_Penh"));
            LocalDate from=switch(range){case "today"->today;case "yesterday"->today.minusDays(1);case "last30"->today.minusDays(29);default->today.minusDays(6);};
            LocalDate until=range.equals("yesterday")?today:today.plusDays(1);
            var revenue=jdbc.sql("""
                    SELECT currency,SUM(paid_amount) revenue FROM (
                     SELECT currency,paid_amount,paid_at FROM template_payment_orders WHERE status='PAID'
                     UNION ALL SELECT currency,paid_amount,paid_at FROM subscriptions WHERE payment_status='PAID'
                    ) settled WHERE paid_at>=? AND paid_at<? GROUP BY currency
                    """).param(from.atStartOfDay(ZoneId.of("Asia/Phnom_Penh")).withZoneSameInstant(ZoneOffset.UTC).toLocalDateTime())
                    .param(until.atStartOfDay(ZoneId.of("Asia/Phnom_Penh")).withZoneSameInstant(ZoneOffset.UTC).toLocalDateTime())
                    .query((rs,n)->rs.getString(1)+" "+Objects.toString(rs.getBigDecimal(2),"0")).list();
            metrics.put("metric.revenue",String.join(" · ",revenue));
        }
    }
    private void rsvpMetrics(Map<String,String> metrics,long id) {
        metrics.put("metric.guests",scalar("SELECT COUNT(*) FROM guests WHERE invitation_id=?",id));
        for(var status:Map.of("ATTENDING","metric.attending","NOT_ATTENDING","metric.declined","MAYBE","metric.maybe").entrySet())
            metrics.put(status.getValue(),scalar("SELECT COUNT(*) FROM rsvps WHERE invitation_id=? AND response_status=?",id,status.getKey()));
        metrics.put("metric.pending",scalar("SELECT COUNT(*) FROM guests g WHERE invitation_id=? AND NOT EXISTS (SELECT 1 FROM rsvps r WHERE r.guest_id=g.guest_id)",id));
        metrics.put("metric.expected",scalar("SELECT COALESCE(SUM(attendee_count),0) FROM rsvps WHERE invitation_id=? AND response_status='ATTENDING'",id));
    }
    private String scalar(String sql,Object... args){var query=jdbc.sql(sql);for(Object arg:args)query.param(arg);return Long.toString(query.query(Long.class).single());}
    private String count(String sql){return scalar(sql);}
    private static Map<String,String> fields(String... pairs){var result=new LinkedHashMap<String,String>();for(int i=0;i<pairs.length;i+=2)if(pairs[i+1]!=null&&!pairs[i+1].isBlank())result.put(pairs[i],pairs[i+1]);return Collections.unmodifiableMap(result);}
    private static String like(String value){return "%"+value.replace("!","!!").replace("%","!%").replace("_","!_")+"%";}
    private static void requireAdmin(boolean admin){if(!admin)throw forbidden();}
    private static ApiException forbidden(){return new ApiException(HttpStatus.FORBIDDEN,"Screen unavailable");}
    private String adminHandoff(String path){return config.adminSiteUrl().replaceAll("/+$","")+"/"+path;}
    public Map<String,Object> publicConfig(String context){return Map.of("enabled",config.enabled()&&config.miniEnabled(),"loginUrl",(context.equals("ADMIN")?config.adminSiteUrl():baseUrl).replaceAll("/+$","")+"/login","miniUrl",config.miniUrl(context));}
}
