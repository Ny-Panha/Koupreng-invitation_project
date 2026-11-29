package com.koupreng.backend.telegram.application;

import com.koupreng.backend.shared.exception.ApiException;
import java.security.SecureRandom;
import java.util.Base64;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import tools.jackson.databind.json.JsonMapper;

@Service
public class TelegramCallbacks {
    private final JdbcClient jdbc;
    private final com.koupreng.backend.telegram.infrastructure.TelegramExperienceProperties config;
    private final JsonMapper mapper=JsonMapper.builder().build();
    private final SecureRandom random=new SecureRandom();
    public TelegramCallbacks(JdbcClient jdbc,com.koupreng.backend.telegram.infrastructure.TelegramExperienceProperties config){this.jdbc=jdbc;this.config=config;}
    public record Route(TelegramScreens.Query query,String language,String preference,Boolean enabled) {}
    public String create(String context,long telegramId,Route route){
        byte[] bytes=new byte[18];random.nextBytes(bytes);
        String token=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        jdbc.sql("INSERT INTO telegram_navigation_callbacks (token_hash,bot_context,telegram_user_id,route_json,expires_at) VALUES (?,?,?,?,DATE_ADD(UTC_TIMESTAMP(6),INTERVAL 20 MINUTE))")
                .param(TelegramInitDataVerifier.digest(token)).param(context).param(telegramId).param(mapper.writeValueAsString(route)).update();
        return "v7:"+token;
    }
    public Route resolve(String context,long telegramId,String payload){
        if(payload==null || !payload.matches("v7:[A-Za-z0-9_-]{24}"))throw stale();
        String json=jdbc.sql("SELECT route_json FROM telegram_navigation_callbacks WHERE token_hash=? AND bot_context=? AND telegram_user_id=? AND expires_at>UTC_TIMESTAMP(6)")
                .param(TelegramInitDataVerifier.digest(payload.substring(3))).param(context).param(telegramId).query(String.class).optional().orElseThrow(TelegramCallbacks::stale);
        try{return mapper.readValue(json,Route.class);}catch(RuntimeException invalid){throw stale();}
    }
    @Scheduled(fixedDelay=3600000,initialDelay=180000)
    public void expire(){if(config.enabled())jdbc.sql("DELETE FROM telegram_navigation_callbacks WHERE expires_at<UTC_TIMESTAMP(6) LIMIT 10000").update();}
    private static ApiException stale(){return new ApiException(HttpStatus.GONE,"Telegram menu expired");}
}
