package com.koupreng.backend.telegram.infrastructure;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties("app.telegram.experience")
public record TelegramExperienceProperties(boolean enabled, boolean miniEnabled,
        @DefaultValue("") String userMiniUrl, @DefaultValue("") String adminMiniUrl,
        @DefaultValue("") String adminToken, @DefaultValue("300") long sessionSeconds,
        @DefaultValue("http://localhost:5174") String adminSiteUrl) {
    public long ttl() { return Math.min(300, Math.max(30, sessionSeconds)); }
    public String miniUrl(String context) { return context.equals("ADMIN") ? adminMiniUrl : userMiniUrl; }
}
