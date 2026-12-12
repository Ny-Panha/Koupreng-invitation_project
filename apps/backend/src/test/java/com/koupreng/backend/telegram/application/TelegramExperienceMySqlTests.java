package com.koupreng.backend.telegram.application;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.*;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.*;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import com.koupreng.backend.user.domain.*;
import com.koupreng.backend.user.infrastructure.persistence.AppUserRepository;
import com.koupreng.backend.telegram.infrastructure.TelegramBotTransport;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(properties={"app.telegram.experience.enabled=true","app.telegram.experience.mini-enabled=true",
        "app.telegram.experience.admin-token=987654321:isolated_admin_token_not_a_credential",
        "app.telegram.experience.user-mini-url=https://mini.example/telegram",
        "app.telegram.user.token=123456789:isolated_user_token_not_a_credential","app.telegram.user.username=isolated_test_bot",
        "app.telegram.user.webhook-secret=isolated_user_webhook_secret_32_chars","TELEGRAM_ALLOWED_ADMIN_IDS=1234567"})
@ActiveProfiles("test") @AutoConfigureMockMvc @Transactional
@EnabledIfEnvironmentVariable(named="RUN_FLYWAY_INTEGRATION",matches="true")
class TelegramExperienceMySqlTests {
    private static final String USER_TOKEN="123456789:isolated_user_token_not_a_credential";
    private static final String ADMIN_TOKEN="987654321:isolated_admin_token_not_a_credential";
    private static final String NONCE="abcdefghijklmnopqrstuvwxyz1234567890";
    @Autowired JdbcClient jdbc;
    @Autowired AppUserRepository users;
    @Autowired TelegramAccounts accounts;
    @Autowired TelegramScreens screens;
    @Autowired TelegramPreferences preferences;
    @Autowired TelegramCallbacks callbacks;
    @Autowired TelegramMiniSessions sessions;
    @Autowired TelegramNativeExperience nativeExperience;
    @Autowired TelegramDeliveryPresentation presentation;
    @Autowired MockMvc mvc;
    @MockitoBean TelegramBotTransport transport;
    private AppUser owner;
    private long eventId;
    private final JsonMapper mapper=JsonMapper.builder().build();
    @DynamicPropertySource static void database(DynamicPropertyRegistry r){
        String url=System.getenv("FLYWAY_TEST_DB_URL");
        if(url==null||!url.matches("jdbc:mysql://127\\.0\\.0\\.1:[0-9]{1,5}/koupreng_telegram_qa_[a-f0-9]{32}\\?.*"))throw new IllegalStateException("Owned QA schema required");
        r.add("spring.datasource.url",()->url);r.add("spring.datasource.username",()->System.getenv("FLYWAY_TEST_DB_USERNAME"));
        r.add("spring.datasource.password",()->System.getenv("FLYWAY_TEST_DB_PASSWORD"));r.add("spring.datasource.driver-class-name",()->"com.mysql.cj.jdbc.Driver");
        r.add("spring.flyway.enabled",()->true);r.add("spring.jpa.hibernate.ddl-auto",()->"validate");r.add("spring.jpa.properties.hibernate.boot.allow_jdbc_metadata_access",()->true);
    }
    @BeforeEach void setup(){
        when(transport.call(anyString(),anyString(),anyMap())).thenReturn(true);
        owner=new AppUser();owner.setEmail("telegram-qa-"+UUID.randomUUID()+"@example.test");owner.setFullName("QA <Owner>");owner.setPasswordHash("not-used");owner.setRole(Role.ADMIN);owner=users.saveAndFlush(owner);
        jdbc.sql("INSERT INTO telegram_owner_links (user_id,telegram_user_id) VALUES (?,1234567)").param(owner.getId()).update();
        jdbc.sql("INSERT INTO invitations (user_id,title,status,event_date,deleted,moderation_status) VALUES (?,'QA celebration','PUBLISHED',CURRENT_DATE,FALSE,'ACTIVE')").param(owner.getId()).update();
        eventId=jdbc.sql("SELECT MAX(invitation_id) FROM invitations WHERE user_id=?").param(owner.getId()).query(Long.class).single();
    }
    @Test void allowlistedTelegramIdentityRequiresDatabaseAdminRole(){
        assertThat(accounts.find("ADMIN",1234567)).isPresent();owner.setRole(Role.USER);users.saveAndFlush(owner);assertThat(accounts.find("ADMIN",1234567)).isEmpty();
        assertThat(accounts.find("USER",1234567)).isPresent();assertThat(accounts.find("ADMIN",7654321)).isEmpty();
    }
    @Test void ambiguousVerifiedAccountMappingsFailClosed(){
        var other=new AppUser();other.setEmail("other-"+UUID.randomUUID()+"@example.test");other.setFullName("Other");other.setPasswordHash("unused");other=users.saveAndFlush(other);
        jdbc.sql("INSERT INTO user_external_identities (user_id,provider,provider_subject,created_at) VALUES (?,'TELEGRAM','1234567',UTC_TIMESTAMP(6))").param(other.getId()).update();
        assertThat(accounts.find("USER",1234567)).isEmpty();assertThat(accounts.find("ADMIN",1234567)).isEmpty();
    }
    @Test void localePersistsAcrossBothBotContextsAndMiniScreens(){
        preferences.language("USER",1234567,owner.getId(),"en");
        assertThat(preferences.locale("ADMIN",1234567,owner.getId())).isEqualTo("en");
        assertThat(screens.load("USER",accounts.require("USER",1234567),1234567,TelegramScreens.Query.home("USER")).locale()).isEqualTo("en");
        preferences.language("ADMIN",1234567,owner.getId(),"km");assertThat(preferences.account(owner.getId()).locale()).isEqualTo("km");
    }
    @Test void unlinkedLanguageIsBotSpecific(){preferences.language("USER",7654321,null,"en");assertThat(preferences.locale("USER",7654321,null)).isEqualTo("en");assertThat(preferences.locale("ADMIN",7654321,null)).isEqualTo("km");}
    @Test void callbacksBindBotAndUserAndExpire(){
        String token=callbacks.create("USER",1234567,new TelegramCallbacks.Route(TelegramScreens.Query.home("USER"),null,null,null));
        assertThat(token.getBytes(StandardCharsets.UTF_8).length).isLessThanOrEqualTo(64);
        assertThat(callbacks.resolve("USER",1234567,token).query().screen()).isEqualTo("home");
        assertThatThrownBy(()->callbacks.resolve("ADMIN",1234567,token)).isInstanceOf(RuntimeException.class);
        assertThatThrownBy(()->callbacks.resolve("USER",7654321,token)).isInstanceOf(RuntimeException.class);
        jdbc.sql("UPDATE telegram_navigation_callbacks SET expires_at=DATE_SUB(UTC_TIMESTAMP(6),INTERVAL 1 SECOND)").update();
        assertThatThrownBy(()->callbacks.resolve("USER",1234567,token)).isInstanceOf(RuntimeException.class);
    }
    @Test void eachEventLookupChecksOwnership(){
        assertThatThrownBy(()->screens.ownedEvent(owner.getId()+1000,eventId)).isInstanceOf(RuntimeException.class);
        var screen=screens.load("USER",accounts.require("USER",1234567),1234567,new TelegramScreens.Query("events",0,0,"","celebration","PUBLISHED","today"));assertThat(screen.rows()).hasSize(1);
        assertThatThrownBy(()->screens.load("USER",new TelegramAccounts.Account(owner.getId()+1000,0,"other","USER",0),0,new TelegramScreens.Query("guests",0,eventId,"","","","today"))).isInstanceOf(RuntimeException.class);
    }
    @Test void signedInitDataExchangesIdempotentlyForSameClientButRejectsReplay(){
        String raw=signed(USER_TOKEN);var request=new TelegramMiniSessions.Exchange(raw,NONCE);
        var first=sessions.exchange("USER",request);var retry=sessions.exchange("USER",request);
        assertThat(first.get("expiresAt")).isEqualTo(retry.get("expiresAt"));
        assertThatThrownBy(()->sessions.exchange("USER",new TelegramMiniSessions.Exchange(raw,NONCE+"x"))).isInstanceOf(RuntimeException.class);
        assertThatThrownBy(()->sessions.exchange("ADMIN",request)).isInstanceOf(RuntimeException.class);
        sessions.revoke(owner.getId());assertThatThrownBy(()->sessions.exchange("USER",request)).isInstanceOf(RuntimeException.class);
    }
    @Test void userMiniTokenCannotCallWebsiteOrAdminApisEvenForAdminAccount() throws Exception {
        String token=(String)sessions.exchange("USER",new TelegramMiniSessions.Exchange(signed(USER_TOKEN),NONCE)).get("accessToken");
        mvc.perform(get("/api/v1/telegram/experience/user/screen").header("Authorization","Bearer "+token)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/telegram/experience/admin/screen").header("Authorization","Bearer "+token)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/admin/users").header("Authorization","Bearer "+token)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/auth/me").header("Authorization","Bearer "+token)).andExpect(status().isForbidden());
    }
    @Test void adminMiniTokenUsesCorrectBotAndRbac() throws Exception {
        String token=(String)sessions.exchange("ADMIN",new TelegramMiniSessions.Exchange(signed(ADMIN_TOKEN),NONCE)).get("accessToken");
        mvc.perform(get("/api/v1/telegram/experience/admin/screen?screen=dashboard").header("Authorization","Bearer "+token)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/telegram/experience/user/screen").header("Authorization","Bearer "+token)).andExpect(status().isForbidden());
    }
    @Test void internalAdminEndpointRequiresSecret()throws Exception{mvc.perform(post("/api/v1/internal/telegram/admin-update").contentType(MediaType.APPLICATION_JSON).content("{\"update_id\":1}")).andExpect(status().isUnauthorized());}
    @ParameterizedTest @ValueSource(strings={"home","events","templates","guests","rsvp","stats","subscription","payments","notifications","settings","language","profile","help","support"})
    void allUserScreensRenderRealScopedData(String screen){assertThat(screens.load("USER",accounts.require("USER",1234567),1234567,new TelegramScreens.Query(screen,0,0,"","","","last7")).title()).isNotBlank();}
    @ParameterizedTest @ValueSource(strings={"dashboard","payments","pending","review","transactions","reports","users","subscriptions","health","security","alerts","settings","language","help"})
    void allAdminScreensRenderUnderRbac(String screen){assertThat(screens.load("ADMIN",accounts.require("ADMIN",1234567),1234567,new TelegramScreens.Query(screen,0,0,"","","","last7")).title()).isNotBlank();}
    @Test void deliveryLocalizesQueuedMessageUsingLatestPreference(){
        presentation.enqueue(owner.getId(),"qa:presentation","countdown",Map.of("event","QA","days",1,"date","2026-12-01","link","https://example.test/telegram"));
        assertThat(jdbc.sql("SELECT telegram_template_key FROM notifications WHERE payment_delivery_key='owner:qa:presentation'").query(String.class).single()).isEqualTo("countdown");
        assertThat(presentation.body("en","countdown",Map.of("event","QA","days",1,"date","2026-12-01","link","https://example.test/telegram"))).contains("1 day to go");
        var p=preferences.account(owner.getId());preferences.save(owner.getId(),new TelegramPreferences.Preferences(p.locale(),p.timezone(),true,true,true,false,true,null,null));
        presentation.enqueue(owner.getId(),"qa:optout","countdown",Map.of());assertThat(jdbc.sql("SELECT COUNT(*) FROM notifications WHERE payment_delivery_key='owner:qa:optout'").query(Long.class).single()).isZero();
    }
    @ParameterizedTest @ValueSource(strings={"km","en"})
    void everyNativeCommandRendersWithIconsAndCompleteLocale(String locale){
        preferences.language("USER",1234567,owner.getId(),locale);preferences.language("ADMIN",1234567,owner.getId(),locale);
        var catalog=new TelegramCatalog();
        for(String context:List.of("USER","ADMIN"))catalog.contract().path(context.equals("USER")?"userCommands":"adminCommands").properties().forEach(entry->{
            if(entry.getKey().equals("stop"))return;
            var update=mapper.readTree("{\"update_id\":"+java.util.concurrent.ThreadLocalRandom.current().nextLong(1,Long.MAX_VALUE)+",\"message\":{\"message_id\":10,\"chat\":{\"id\":1234567,\"type\":\"private\"},\"from\":{\"id\":1234567,\"is_bot\":false},\"text\":\"/"+entry.getKey()+"\"}}");
            var result=nativeExperience.receive(context,update);assertThat(result.get("method")).isEqualTo("sendMessage");
            assertThat(result.get("text").toString()).doesNotContain("link.payway.com.kh","????");
            assertThat(result.get("reply_markup").toString()).contains("v7:");
        });
    }
    @Test void deletedNavigationMessageFallsBackWithoutLosingTheMenu(){
        preferences.language("USER",1234567,owner.getId(),"en");
        String token=callbacks.create("USER",1234567,new TelegramCallbacks.Route(TelegramScreens.Query.home("USER"),null,null,null));
        when(transport.call(anyString(),eq("editMessageText"),anyMap())).thenReturn(false);
        var result=nativeExperience.receive("USER",mapper.readTree("{\"update_id\":123,\"callback_query\":{\"id\":\"callback-fixture\",\"data\":\""+token+"\",\"from\":{\"id\":1234567,\"is_bot\":false},\"message\":{\"message_id\":987,\"chat\":{\"id\":1234567,\"type\":\"private\"}}}}"));
        assertThat(result.get("method")).isEqualTo("sendMessage");assertThat(result.get("reply_markup").toString()).contains("💳");
    }
    @Test void richNotificationEscapesContentAndReplacesRawLocalUrlsWithSecureActions(){
        var args=Map.<String,Object>of("event","QA <script>alert(1)</script> & celebration","days",7,"date",LocalDate.now(ZoneId.of("Asia/Phnom_Penh")).plusDays(7).toString(),"eventId",eventId,"link","http://localhost:5173/app/events/2");
        jdbc.sql("UPDATE invitations SET event_date=? WHERE invitation_id=?").param(args.get("date")).param(eventId).update();
        var n=new com.koupreng.backend.notification.domain.Notification();n.setUser(owner);n.setRecipientTelegramId("1234567");n.setPaymentDeliveryKey("owner:qa:rich");n.setTelegramTemplateKey("countdown");n.setTelegramTemplateArgs(mapper.writeValueAsString(args));
        preferences.language("USER",1234567,owner.getId(),"en");var result=presentation.render(n,Instant.now());
        assertThat(result.html()).isTrue();assertThat(result.text()).contains("<b>7 days to go</b>","&lt;script&gt;","&amp;").doesNotContain("http://localhost","<script>");
        assertThat(result.replyMarkup().toString()).contains("https://mini.example/telegram?screen=event&eventId="+eventId);
        preferences.language("USER",1234567,owner.getId(),"km");assertThat(presentation.render(n,Instant.now()).text()).contains("<b>៧ ថ្ងៃ</b>");
        assertThat(presentation.render(n,Instant.now().plusSeconds(86400)).allowed()).isFalse();
    }
    @Test void nativeDashboardUsesIconsLocalizedDatesAndRevenue(){
        preferences.language("ADMIN",1234567,owner.getId(),"en");
        jdbc.sql("UPDATE invitations SET event_date='2035-02-17',venue_name='QA Demo Ballroom' WHERE invitation_id=?").param(eventId).update();
        var update=mapper.readTree("{\"update_id\":998,\"message\":{\"message_id\":10,\"chat\":{\"id\":1234567,\"type\":\"private\"},\"from\":{\"id\":1234567,\"is_bot\":false},\"text\":\"/dashboard\"}}");
        String text=nativeExperience.receive("ADMIN",update).get("text").toString();
        assertThat(text).contains("📊 At a glance","🗓️ Events","👥 Total guests","📍 Venue","17 Feb 2035","💰 Confirmed revenue: <b>").doesNotContain("2035-02-17");
    }
    private String signed(String token){try{var fields=new TreeMap<String,String>();fields.put("auth_date",Long.toString(Instant.now().getEpochSecond()));fields.put("user","{\"id\":1234567,\"first_name\":\"QA\"}");String text=fields.entrySet().stream().map(e->e.getKey()+"="+e.getValue()).collect(java.util.stream.Collectors.joining("\n"));Mac mac=Mac.getInstance("HmacSHA256");mac.init(new SecretKeySpec("WebAppData".getBytes(StandardCharsets.UTF_8),"HmacSHA256"));byte[] key=mac.doFinal(token.getBytes(StandardCharsets.UTF_8));mac.init(new SecretKeySpec(key,"HmacSHA256"));fields.put("hash",HexFormat.of().formatHex(mac.doFinal(text.getBytes(StandardCharsets.UTF_8))));return fields.entrySet().stream().map(e->e.getKey()+"="+URLEncoder.encode(e.getValue(),StandardCharsets.UTF_8)).collect(java.util.stream.Collectors.joining("&"));}catch(Exception impossible){throw new IllegalStateException(impossible);}}
}
