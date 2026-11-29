package com.koupreng.backend.telegram.application;

import java.time.*;
import java.time.format.*;
import java.text.NumberFormat;
import java.util.*;
import org.springframework.stereotype.Component;

/** Presentation only: calendar dates and counts are localized; bank identifiers stay exact. */
@Component
public class TelegramVisuals {
    private final TelegramCatalog catalog;
    public TelegramVisuals(TelegramCatalog catalog){this.catalog=catalog;}
    public static Locale locale(String value){return Locale.forLanguageTag(value.equals("km")?"km-KH-u-nu-khmr":"en-GB");}
    public static String count(String locale,Object value){
        try{return NumberFormat.getIntegerInstance(locale(locale)).format(Long.parseLong(String.valueOf(value)));}
        catch(NumberFormatException invalid){return Objects.toString(value,"");}
    }
    public String status(String locale,String value){
        String key=catalog.contract().path("statusMap").path(Objects.toString(value,"")).asString("unknown");
        return catalog.label(locale,"status."+key);
    }
    public String field(String locale,String key,String value,String timezone){
        if(key.equals("metric.revenue") && value.isBlank())return catalog.text(locale,"metric.noRevenue");
        if(key.equals("field.role") && Set.of("USER","ADMIN").contains(value))return catalog.text(locale,"role."+value);
        if(key.startsWith("metric.") && value.matches("[0-9]+"))return count(locale,value);
        if(Set.of("field.date","field.expires").contains(key))return date(locale,value,timezone);
        return value;
    }
    public static String date(String locale,String value,String timezone){
        try{
            var formatter=DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(locale(locale)).withDecimalStyle(DecimalStyle.of(locale(locale)));
            if(value.matches("\\d{4}-\\d{2}-\\d{2}"))return LocalDate.parse(value).format(formatter);
            if(value.matches("\\d{4}-\\d{2}-\\d{2} .*")){
                var date=LocalDateTime.parse(value.replace(' ','T')).atOffset(ZoneOffset.UTC).atZoneSameInstant(ZoneId.of(timezone));
                return date.format(formatter)+" · "+date.format(DateTimeFormatter.ofLocalizedTime(FormatStyle.SHORT).withLocale(locale(locale)).withDecimalStyle(DecimalStyle.of(locale(locale))));
            }
        }catch(DateTimeException invalidLegacyValue){/* Keep unknown source values intact. */}
        return value;
    }
    public static String escape(Object value){return Objects.toString(value,"").replace("&","&amp;").replace("<","&lt;").replace(">","&gt;").replace("\"","&quot;");}
    public static String plain(String value){return value.replaceAll("</?(?:b|code|i)>","").replace("&lt;","<").replace("&gt;",">").replace("&quot;","\"").replace("&amp;","&");}
}
