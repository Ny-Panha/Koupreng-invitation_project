package com.koupreng.backend.telegram.application;

import static org.assertj.core.api.Assertions.*;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.*;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import com.koupreng.backend.shared.exception.ApiException;

class TelegramContractTests {
    private final TelegramCatalog catalog=new TelegramCatalog();
    private static final String TOKEN="123456789:isolated_test_token_not_a_real_credential";
    private static final Instant NOW=Instant.parse("2026-11-28T14:00:00Z");
    @Test void catalogsHaveMatchingKeysAndEveryStatusResolves(){
        var km=catalog.contract().path("locales").path("km");var en=catalog.contract().path("locales").path("en");
        assertThat(km.propertyNames()).containsExactlyInAnyOrderElementsOf(en.propertyNames());
        catalog.contract().path("statusMap").properties().forEach(e->{assertThat(catalog.status("km",e.getKey())).isNotBlank();assertThat(catalog.status("en",e.getKey())).isNotBlank();});
        assertThat(catalog.status("en","NEW_UNKNOWN_STATE")).isEqualTo("Not checked");
    }
    @Test void correctBotHmacWithComplexUnicodeIsAccepted(){
        assertThat(TelegramInitDataVerifier.verify(signed(TOKEN,NOW.getEpochSecond(),""),TOKEN,NOW,300).telegramId()).isEqualTo(1234567);
    }
    @Test void wrongBotCannotAuthenticate(){assertThatThrownBy(()->TelegramInitDataVerifier.verify(signed(TOKEN,NOW.getEpochSecond(),""),TOKEN+"other",NOW,300)).isInstanceOf(ApiException.class);}
    @ParameterizedTest @ValueSource(longs={-301,31}) void oldAndFutureDatesAreRejected(long offset){assertThatThrownBy(()->TelegramInitDataVerifier.verify(signed(TOKEN,NOW.getEpochSecond()+offset,""),TOKEN,NOW,300)).isInstanceOf(ApiException.class);}
    @Test void duplicateFieldCannotShadowSignedIdentity(){String value=signed(TOKEN,NOW.getEpochSecond(),"");assertThatThrownBy(()->TelegramInitDataVerifier.verify(value+"&user=%7B%22id%22%3A1%7D",TOKEN,NOW,300)).isInstanceOf(ApiException.class);}
    @ParameterizedTest @ValueSource(strings={"", "hash=bad", "auth_date=%ZZ", "hash="}) void malformedInputIsRejected(String raw){assertThatThrownBy(()->TelegramInitDataVerifier.verify(raw,TOKEN,NOW,300)).isInstanceOf(ApiException.class);}
    @Test void payloadMutationIsRejected(){String value=signed(TOKEN,NOW.getEpochSecond(),"");assertThatThrownBy(()->TelegramInitDataVerifier.verify(value.replace("1234567","7654321"),TOKEN,NOW,300)).isInstanceOf(ApiException.class);}
    @Test void signatureFieldIsIncludedInBotHmac(){assertThat(TelegramInitDataVerifier.verify(signed(TOKEN,NOW.getEpochSecond(),"signed_third_party_value"),TOKEN,NOW,300).telegramId()).isEqualTo(1234567);}
    @Test void preferencesRejectEqualQuietHoursAndUnknownTimezone(){
        assertThatThrownBy(()->TelegramPreferences.validate(new TelegramPreferences.Preferences("en","Mars/Unknown",true,true,true,true,true,null,null))).isInstanceOf(ApiException.class);
        assertThatThrownBy(()->TelegramPreferences.validate(new TelegramPreferences.Preferences("km","Asia/Phnom_Penh",true,true,true,true,true,LocalTime.NOON,LocalTime.NOON))).isInstanceOf(ApiException.class);
        TelegramPreferences.validate(new TelegramPreferences.Preferences("km","Asia/Phnom_Penh",true,true,true,true,true,LocalTime.of(22,0),LocalTime.of(7,0)));
    }
    @Test void userSuppliedTextIsEscaped(){assertThat(TelegramNativeExperience.escape("<a href=\"x\">&" )).isEqualTo("&lt;a href=&quot;x&quot;&gt;&amp;");}
    @Test void nativeIconsAlwaysKeepTheLocalizedLabel(){
        for(String context:List.of("userActions","adminActions"))catalog.contract().path(context).forEach(n->{
            assertThat(catalog.label("km",n.asString())).endsWith(catalog.text("km",n.asString())).doesNotStartWith("?");
            assertThat(catalog.label("en",n.asString())).endsWith(catalog.text("en",n.asString()));
        });
        assertThat(catalog.label("en","payments")).startsWith("💳 ");
    }
    @Test void overnightQuietHoursDeferInTheSelectedTimezone(){
        var p=new TelegramPreferences.Preferences("en","Asia/Phnom_Penh",true,true,true,true,true,LocalTime.of(22,0),LocalTime.of(7,0));
        assertThat(TelegramDeliveryPresentation.quietUntil(p,Instant.parse("2026-11-28T16:30:00Z"))).isEqualTo(Instant.parse("2026-11-29T00:00:00Z"));
        assertThat(TelegramDeliveryPresentation.quietUntil(p,Instant.parse("2026-11-28T08:30:00Z"))).isNull();
    }
    @Test void datesAndCountsAreReadableInBothLocalesWithoutShiftingCalendarDates(){
        assertThat(TelegramVisuals.date("en","2035-02-17","America/New_York")).isEqualTo("17 Feb 2035");
        assertThat(TelegramVisuals.count("km",7)).isEqualTo("៧");
        assertThat(TelegramVisuals.date("km","2035-02-17","America/New_York")).contains("១៧","២០៣៥");
    }
    @Test void noRecordedRevenueHasAnExplicitLocalizedMeaning(){
        var visuals=new TelegramVisuals(catalog);
        assertThat(visuals.field("en","metric.revenue","","Asia/Phnom_Penh")).isEqualTo("No recorded revenue in this period");
        assertThat(visuals.field("km","metric.revenue","","Asia/Phnom_Penh")).isEqualTo(catalog.text("km","metric.noRevenue"));
    }
    @Test void queryBoundsPaginationAndRejectsBadRoutes(){assertThat(new TelegramScreens.Query("events",-1,0,"","","","today").page()).isZero();assertThatThrownBy(()->new TelegramScreens.Query("../admin",0,0,"","","","today")).isInstanceOf(ApiException.class);}
    private static String signed(String token,long date,String signature){
        try{
            var data=new TreeMap<String,String>();data.put("auth_date",Long.toString(date));data.put("query_id","test-query");data.put("user","{\"id\":1234567,\"first_name\":\"សុភា & test\"}");
            if(!signature.isEmpty())data.put("signature",signature);
            String check=data.entrySet().stream().map(e->e.getKey()+"="+e.getValue()).collect(java.util.stream.Collectors.joining("\n"));
            Mac mac=Mac.getInstance("HmacSHA256");mac.init(new SecretKeySpec("WebAppData".getBytes(StandardCharsets.UTF_8),"HmacSHA256"));byte[] key=mac.doFinal(token.getBytes(StandardCharsets.UTF_8));
            mac.init(new SecretKeySpec(key,"HmacSHA256"));data.put("hash",HexFormat.of().formatHex(mac.doFinal(check.getBytes(StandardCharsets.UTF_8))));
            return data.entrySet().stream().map(e->e.getKey()+"="+URLEncoder.encode(e.getValue(),StandardCharsets.UTF_8)).collect(java.util.stream.Collectors.joining("&"));
        }catch(Exception impossible){throw new IllegalStateException(impossible);}
    }
}
