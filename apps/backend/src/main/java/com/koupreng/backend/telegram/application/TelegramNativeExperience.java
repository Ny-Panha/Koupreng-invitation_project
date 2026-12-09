package com.koupreng.backend.telegram.application;

import com.koupreng.backend.notification.infrastructure.TelegramUserBotProperties;
import com.koupreng.backend.notification.infrastructure.persistence.TelegramOwnerRepository;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.telegram.infrastructure.*;
import java.util.*;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;

@Service
public class TelegramNativeExperience {
    private final TelegramCatalog catalog;
    private final TelegramAccounts accounts;
    private final TelegramPreferences preferences;
    private final TelegramCallbacks callbacks;
    private final TelegramScreens screens;
    private final TelegramBotTransport transport;
    private final TelegramUserBotProperties bot;
    private final TelegramExperienceProperties config;
    private final TelegramOwnerRepository owners;
    private final TelegramVisuals visuals;
    public TelegramNativeExperience(TelegramCatalog catalog,TelegramAccounts accounts,TelegramPreferences preferences,
            TelegramCallbacks callbacks,TelegramScreens screens,TelegramBotTransport transport,TelegramUserBotProperties bot,
            TelegramExperienceProperties config,TelegramOwnerRepository owners,TelegramVisuals visuals){
        this.catalog=catalog;this.accounts=accounts;this.preferences=preferences;this.callbacks=callbacks;this.screens=screens;
        this.transport=transport;this.bot=bot;this.config=config;this.owners=owners;this.visuals=visuals;
    }
    public boolean enabled(){return config.enabled();}
    /** Compose an outbound snapshot for an already verified, consenting recipient. No update is fabricated. */
    public Map<String,Object> composeForLinkedRecipient(String context,long telegramId,TelegramScreens.Query query){
        if(!enabled())throw new ApiException(org.springframework.http.HttpStatus.NOT_FOUND,"Telegram experience unavailable");
        var account=accounts.require(context,telegramId);
        if(context.equals("USER") && owners.activeOwner(telegramId).filter(id->id==account.userId()).isEmpty())
            throw new ApiException(org.springframework.http.HttpStatus.FORBIDDEN,"Telegram notification consent required");
        return render(context,telegramId,context.equals("ADMIN")?config.adminToken():bot.token(),false,0,screens.load(context,account,telegramId,query),query,"");
    }
    @org.springframework.transaction.annotation.Transactional
    public Map<String,Object> receive(String context,JsonNode update){
        var callback=update.path("callback_query");boolean isCallback=callback.isObject();
        var message=isCallback?callback.path("message"):update.path("message");
        var from=isCallback?callback.path("from"):message.path("from");
        long id=from.path("id").asLong(0); long chatId=message.path("chat").path("id").asLong(0);
        if(!"private".equals(message.path("chat").path("type").asString()) || id<=0 || chatId!=id
                || from.path("is_bot").asBoolean(true) || (!isCallback && (message.has("forward_origin")||message.has("sender_chat")||message.has("via_bot"))))return Map.of();
        String token=context.equals("ADMIN")?config.adminToken():bot.token();
        if(isCallback)transport.call(token,"answerCallbackQuery",Map.of("callback_query_id",callback.path("id").asString("")));
        // User service already admits and deduplicates commands before delegation. Callbacks/admin use the same durable ledger.
        if(update.path("update_id").asLong(-1)<0)return Map.of();
        if((isCallback || context.equals("ADMIN")) && !owners.acceptUpdate(token.substring(0,token.indexOf(':')),update.path("update_id").asLong(-1)))return Map.of();
        var account=accounts.find(context,id).orElse(null);
        Long userId=account==null?null:account.userId();
        String locale=preferences.locale(context,id,userId);
        TelegramScreens.Query q=TelegramScreens.Query.home(context);
        String notice="";
        try{
            if(isCallback){
                var route=callbacks.resolve(context,id,callback.path("data").asString(""));q=route.query();
                if(route.language()!=null){preferences.language(context,id,userId,route.language());locale=route.language();notice=catalog.text(locale,"language.changed");}
                if(route.preference()!=null && userId!=null){savePreference(userId,route.preference(),Boolean.TRUE.equals(route.enabled()));notice=catalog.text(locale,"saved");}
            }else{
                String[] parts=message.path("text").asString("").strip().split("\\s+",2);
                String command=parts[0].replaceFirst("@.*$","").replaceFirst("^/","");
                String screen=catalog.contract().path(context.equals("ADMIN")?"adminCommands":"userCommands").path(command).asString("");
                if(screen.isEmpty())screen="help";
                if(Set.of("detect","confirm").contains(command)){screen="review";notice=catalog.text(locale,"payment.detectHelp");}
                if(command.equals("settings") && parts.length>1 && userId!=null){
                    saveSchedule(userId,parts[1]);notice=catalog.text(locale,"saved");
                }
                q=new TelegramScreens.Query(screen,0,0,"",parts.length>1?parts[1]:"","","last7");
                if(!preferences.chosen(context,id))q=new TelegramScreens.Query("language",0,0,"","","","last7");
            }
            return render(context,id,token,isCallback,message.path("message_id").asLong(),screens.load(context,account,id,q),q,notice);
        }catch(ApiException failure){
            String key=switch(failure.getStatus().value()){case 400->"error.invalid";case 404->"error.notFound";case 410->"error.stale";case 503->"error.unavailable";default->"error.forbidden";};
            return render(context,id,token,isCallback,message.path("message_id").asLong(),screens.load(context,account,id,TelegramScreens.Query.home(context)),TelegramScreens.Query.home(context),catalog.text(locale,key));
        }
    }
    public void savePreference(long userId,String key,boolean on){
        var p=preferences.account(userId);
        if(!Set.of("publication","rsvp","payment","countdown","daily").contains(key))throw new IllegalArgumentException();
        preferences.save(userId,new TelegramPreferences.Preferences(p.locale(),p.timezone(),key.equals("publication")?on:p.publication(),key.equals("rsvp")?on:p.rsvp(),
                key.equals("payment")?on:p.payment(),key.equals("countdown")?on:p.countdown(),key.equals("daily")?on:p.daily(),p.quietStart(),p.quietEnd()));
    }
    private void saveSchedule(long userId,String value){
        var p=preferences.account(userId);String[] args=value.strip().split("\\s+");
        String zone=p.timezone();java.time.LocalTime start=p.quietStart(),end=p.quietEnd();
        try {
            if(args.length==2 && args[0].equals("timezone"))zone=java.time.ZoneId.of(args[1]).getId();
            else if(args.length==2 && args[0].equals("quiet") && args[1].equals("off")){start=null;end=null;}
            else if(args.length==3 && args[0].equals("quiet")){start=java.time.LocalTime.parse(args[1]);end=java.time.LocalTime.parse(args[2]);}
            else throw new IllegalArgumentException();
        }catch(RuntimeException invalid){throw new ApiException(org.springframework.http.HttpStatus.BAD_REQUEST,"Invalid notification schedule");}
        preferences.save(userId,new TelegramPreferences.Preferences(p.locale(),zone,p.publication(),p.rsvp(),p.payment(),p.countdown(),p.daily(),start,end));
    }
    private Map<String,Object> render(String context,long id,String token,boolean callback,long messageId,TelegramScreens.Screen screen,TelegramScreens.Query q,String notice){
        String locale=screen.locale();var text=new StringBuilder("<b>").append(context.equals("ADMIN")?"🛡 ":"💌 ").append(escape(catalog.text(locale,context.equals("ADMIN")?"brand.admin":"brand.user"))).append("</b>\n");
        text.append("<b>").append(escape(catalog.label(locale,screen.screen()))).append("</b>\n\n").append(escape(notice.isEmpty()?screen.description():notice)).append("\n");
        String zone=screen.preferences()==null?"Asia/Phnom_Penh":screen.preferences().timezone();
        if(!screen.metrics().isEmpty())text.append("\n<b>").append(escape(catalog.label(locale,"section.overview"))).append("</b>\n");
        screen.metrics().forEach((key,value)->text.append("\n").append(escape(catalog.label(locale,key))).append(": <b>")
                .append(escape(visuals.field(locale,key,value,zone))).append("</b>"));
        if(q.screen().equals("settings") && screen.preferences()!=null){var p=screen.preferences();text.append("\n\n").append(escape(catalog.text(locale,"field.timezone"))).append(": ").append(escape(p.timezone()))
                .append("\n").append(escape(catalog.text(locale,"settings.quiet"))).append(": ").append(p.quietStart()==null?escape(catalog.text(locale,"off")):p.quietStart()+"–"+p.quietEnd())
                .append("\n").append(escape(catalog.text(locale,"settings.timeHelp")));}
        if(!screen.rows().isEmpty())text.append("\n\n<b>").append(escape(catalog.label(locale,Set.of("home","dashboard","events","event").contains(q.screen())?"section.events":"section.records"))).append("</b>");
        for(var row:screen.rows()){
            text.append("\n\n").append(Set.of("home","dashboard","events","event").contains(q.screen())?"💌 ":"📄 ").append("<b>").append(escape(limit(row.title(),100))).append("</b>\n").append(escape(visuals.status(locale,row.status())));
            row.fields().entrySet().stream().limit(q.screen().equals("payment")||q.screen().equals("transactions")?5:2)
                    .forEach(e->text.append("\n").append(escape(catalog.label(locale,e.getKey()))).append(": ").append(escape(limit(visuals.field(locale,e.getKey(),e.getValue(),zone),100))));
        }
        String refreshedTime=screen.refreshedAt().atZone(java.time.ZoneId.of(zone)).format(java.time.format.DateTimeFormatter.ofLocalizedTime(java.time.format.FormatStyle.SHORT).withLocale(TelegramVisuals.locale(locale)));
        text.append("\n\n🔄 ").append(escape(catalog.format(locale,"updated",Map.of("time",refreshedTime))));
        if(screen.rows().isEmpty() && Set.of("events","guests","rsvp","payments","pending","review","transactions","subscriptions","notifications","alerts","users").contains(q.screen()))
            text.append("\n\n").append(escape(catalog.text(locale,q.search().isBlank()?"empty.body":"empty.search")));
        var keyboard=new ArrayList<List<Map<String,Object>>>();
        if(q.screen().equals("language")) keyboard.add(List.of(button(context,id,catalog.label(locale,"language.km"),new TelegramCallbacks.Route(TelegramScreens.Query.home(context),"km",null,null)),
                button(context,id,catalog.label(locale,"language.en"),new TelegramCallbacks.Route(TelegramScreens.Query.home(context),"en",null,null))));
        for(var row:screen.rows()) if(!row.action().isEmpty())keyboard.add(List.of(nav(context,id,limit(row.title(),45),new TelegramScreens.Query(row.action(),0,row.eventId(),row.action().equals("payment")||row.action().equals("template")?row.id():"","","","last7"))));
        if(q.screen().equals("event"))keyboard.add(List.of(nav(context,id,catalog.label(locale,"guests"),new TelegramScreens.Query("guests",0,q.eventId(),"","","","last7")),
                nav(context,id,catalog.label(locale,"rsvp"),new TelegramScreens.Query("rsvp",0,q.eventId(),"","","","last7"))));
        if(q.screen().equals("settings") && screen.preferences()!=null){
            var p=screen.preferences();
            for(var e:Map.of("publication",p.publication(),"rsvp",p.rsvp(),"payment",p.payment(),"countdown",p.countdown(),"daily",p.daily()).entrySet())
                keyboard.add(List.of(button(context,id,(e.getValue()?"🔔 ":"🔕 ")+catalog.text(locale,"settings."+e.getKey())+" · "+catalog.text(locale,e.getValue()?"on":"off"),new TelegramCallbacks.Route(q,null,e.getKey(),!e.getValue()))));
        }
        var pages=new ArrayList<Map<String,Object>>();
        if(q.page()>0)pages.add(nav(context,id,catalog.label(locale,"previous"),new TelegramScreens.Query(q.screen(),q.page()-1,q.eventId(),q.ref(),q.search(),q.filter(),q.range())));
        if(screen.hasNext())pages.add(nav(context,id,catalog.label(locale,"next"),new TelegramScreens.Query(q.screen(),q.page()+1,q.eventId(),q.ref(),q.search(),q.filter(),q.range())));
        if(!pages.isEmpty())keyboard.add(pages);
        var filters=switch(q.screen()){
            case "events"->List.of("DRAFT","PUBLISHED");case "templates"->List.of("FREE","PREMIUM");
            case "guests","rsvp"->q.eventId()>0?List.of("ATTENDING","NOT_ATTENDING","MAYBE","PENDING"):List.<String>of();
            case "payments"->List.of("PENDING","PAID_PENDING_REVIEW","PAID","FAILED");default->List.<String>of();};
        if(!filters.isEmpty()){
            var choices=new ArrayList<Map<String,Object>>();choices.add(nav(context,id,catalog.text(locale,"all"),new TelegramScreens.Query(q.screen(),0,q.eventId(),q.ref(),q.search(),"",q.range())));
            for(String state:filters)choices.add(nav(context,id,catalog.status(locale,state),new TelegramScreens.Query(q.screen(),0,q.eventId(),q.ref(),q.search(),state,q.range())));
            for(int i=0;i<choices.size();i+=2)keyboard.add(choices.subList(i,Math.min(i+2,choices.size())));
        }
        if(context.equals("ADMIN")&&Set.of("reports","dashboard").contains(q.screen())){
            for(var pair:List.of(List.of("today","yesterday"),List.of("last7","last30"))){var buttons=new ArrayList<Map<String,Object>>();for(String range:pair)buttons.add(nav(context,id,catalog.text(locale,range),new TelegramScreens.Query(q.screen(),0,0,"","","",range)));keyboard.add(buttons);}
        }
        if(q.screen().equals("home")||q.screen().equals("dashboard")){
            for(int i=0;i<screen.actions().size();i+=2){var pair=new ArrayList<Map<String,Object>>();for(String action:screen.actions().subList(i,Math.min(i+2,screen.actions().size())))
                pair.add(nav(context,id,catalog.buttonLabel(locale,action),new TelegramScreens.Query(action,0,0,"","","","last7")));keyboard.add(pair);}
        }
        if(!screen.miniUrl().isBlank() && screen.miniUrl().startsWith("https://")) {
            String url=screen.miniUrl()+(screen.miniUrl().contains("?")?"&":"?")+"screen="+q.screen()+"&eventId="+q.eventId()+"&ref="+java.net.URLEncoder.encode(q.ref(),java.nio.charset.StandardCharsets.UTF_8);
            keyboard.add(List.of(Map.of("text",catalog.label(locale,"openApp"),"web_app",Map.of("url",url))));
        }
        if(!screen.handoff().isBlank())keyboard.add(List.of(Map.of("text",catalog.label(locale,screen.linked()?"manage":"connect"),"url",screen.handoff())));
        keyboard.add(List.of(nav(context,id,catalog.label(locale,"home"),TelegramScreens.Query.home(context)),nav(context,id,catalog.label(locale,"refresh"),q)));
        var payload=new LinkedHashMap<String,Object>();payload.put("chat_id",id);
        if(text.length()>3900)payload.put("text",limit(text.toString().replaceAll("</?b>","").replace("&lt;","<").replace("&gt;",">").replace("&quot;","\"").replace("&amp;","&"),3900));
        else {payload.put("text",text.toString());payload.put("parse_mode","HTML");}
        payload.put("link_preview_options",Map.of("is_disabled",true));payload.put("reply_markup",Map.of("inline_keyboard",keyboard));
        if(callback){payload.put("message_id",messageId);if(transport.call(token,"editMessageText",payload))return Map.of();payload.remove("message_id");}
        payload.put("method","sendMessage");return payload;
    }
    private Map<String,Object> nav(String context,long id,String label,TelegramScreens.Query query){return button(context,id,label,new TelegramCallbacks.Route(query,null,null,null));}
    private Map<String,Object> button(String context,long id,String label,TelegramCallbacks.Route route){return Map.of("text",label,"callback_data",callbacks.create(context,id,route));}
    public static String escape(String value){return Objects.toString(value,"").replace("&","&amp;").replace("<","&lt;").replace(">","&gt;").replace("\"","&quot;");}
    private static String limit(String value,int max){return value==null?"":value.length()<=max?value:value.substring(0,max-1)+"…";}
}
