package com.koupreng.backend.notification.application;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.koupreng.backend.notification.infrastructure.TelegramUserBotProperties;
import com.koupreng.backend.notification.infrastructure.persistence.TelegramGuestReminderRepository;
import com.koupreng.backend.notification.infrastructure.persistence.TelegramOwnerRepository;
import com.koupreng.backend.shared.config.AppProperties;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.user.application.CurrentUserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

class TelegramOwnerServiceTests {
    private final String secret = "s".repeat(32);
    private final TelegramOwnerRepository owners = mock(TelegramOwnerRepository.class);
    private TelegramOwnerService service;

    @BeforeEach
    void setup() {
        var app = new AppProperties();
        app.getInvitation().setPublicBaseUrl("http://localhost:5173");
        service = new TelegramOwnerService(mock(CurrentUserService.class), owners,
                mock(TelegramGuestReminderRepository.class),
                new TelegramUserBotProperties("10001:" + "x".repeat(30), "fixture_user_bot", secret), app);
    }

    @ParameterizedTest
    @ValueSource(strings = {"/start", "/help", "/menu"})
    void advertisedCommandsReturnBilingualTelegramMethodResponses(String command) {
        when(owners.acceptUpdate("10001", 1)).thenReturn(true);
        var reply = service.receive(secret, update(command, "private", 123, false, ""));
        assertEquals("sendMessage", reply.get("method"));
        assertEquals(123L, reply.get("chat_id"));
        String text = (String) reply.get("text");
        assertTrue(text.contains("Settings"));
        assertTrue(text.codePoints().anyMatch(c -> c >= 0x1780 && c <= 0x17FF));
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"wrong"})
    void invalidSecretsNeverReachOwnerState(String supplied) {
        assertThrows(ApiException.class, () -> service.receive(supplied, update("/start", "private", 123, false, "")));
        verifyNoInteractions(owners);
    }

    @ParameterizedTest
    @ValueSource(strings = {"bot", "forward", "other-chat", "group"})
    void untrustedMessageContextsCannotLinkOrDisconnect(String defect) {
        JsonNode update = update("/stop", defect.equals("group") ? "group" : "private",
                defect.equals("other-chat") ? 456 : 123, defect.equals("bot"),
                defect.equals("forward") ? ",\"forward_origin\":{}" : "");
        assertEquals(java.util.Map.of(), service.receive(secret, update));
        verifyNoInteractions(owners);
    }

    @Test
    void durableDuplicateDoesNotRepeatTheReply() {
        when(owners.acceptUpdate("10001", 1)).thenReturn(false);
        assertEquals(java.util.Map.of(), service.receive(secret, update("/help", "private", 123, false, "")));
    }

    private JsonNode update(String text, String type, long chat, boolean bot, String extra) {
        return new JsonMapper().readTree("""
                {"update_id":1,"message":{"message_id":1,"chat":{"id":%d,"type":"%s"},
                "from":{"id":123,"is_bot":%s},"text":"%s"%s}}
                """.formatted(chat, type, bot, text, extra));
    }
}
