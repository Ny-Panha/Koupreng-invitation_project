package com.koupreng.backend.telegram.application;

import static org.junit.jupiter.api.Assertions.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.zip.CRC32;
import org.junit.jupiter.api.Test;

class TelegramMigrationChecksumTests {
    @Test void appliedV58RemainsStableAndCallbacksUseV59() throws Exception {
        Path original=Path.of("src/main/resources/db/migration/V58__telegram_experience_preferences_and_sessions.sql");
        CRC32 crc=new CRC32();for(String line:Files.readAllLines(original,StandardCharsets.UTF_8))crc.update(line.getBytes(StandardCharsets.UTF_8));
        assertEquals(-1318392531,(int)crc.getValue(),"Preserve applied V58; add all further changes as new migrations");
        assertFalse(Files.readString(original).contains("CREATE TABLE telegram_navigation_callbacks"));
        assertTrue(Files.readString(Path.of("src/main/resources/db/migration/V59__telegram_navigation_callbacks.sql")).contains("CREATE TABLE telegram_navigation_callbacks"));
    }
}
