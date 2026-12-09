package com.koupreng.backend.telegram.application;

import java.io.IOException;
import java.util.Map;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** One canonical, generated contract for chat, web and delivery workers. */
@Component
public class TelegramCatalog {
    private final JsonNode contract;
    public TelegramCatalog() {
        try (var input = new ClassPathResource("telegram/v71.json").getInputStream()) {
            contract = JsonMapper.builder().build().readTree(input);
        } catch (IOException ex) { throw new IllegalStateException("Telegram catalog unavailable", ex); }
    }
    public String text(String locale, String key) {
        var value = contract.path("locales").path(locale(locale)).path(key);
        if (!value.isString()) throw new IllegalArgumentException("Unknown Telegram translation: " + key);
        return value.asString();
    }
    public String format(String locale, String key, Map<String, ?> args) {
        String result = text(locale, key);
        for (var entry : args.entrySet()) result = result.replace("{" + entry.getKey() + "}", String.valueOf(entry.getValue()));
        return result;
    }
    public JsonNode contract() { return contract; }
    public String label(String locale,String key) {
        String icon=contract.path("icons").path(key).asString("");
        return (icon.isEmpty()?"":icon+" ")+text(locale,key);
    }
    public String buttonLabel(String locale,String key) {
        String icon=contract.path("icons").path(key).asString("");
        return (icon.isEmpty()?"":icon+" ")+contract.path("locales").path(locale(locale)).path("nav."+key).asString(text(locale,key));
    }
    public static String locale(String value) { return "en".equals(value) ? "en" : "km"; }
    public String status(String locale, String status) {
        return text(locale, "status." + contract.path("statusMap").path(status == null ? "" : status).asString("unknown"));
    }
}
