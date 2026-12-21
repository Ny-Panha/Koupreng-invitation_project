package com.koupreng.backend.shared.persistence.migration;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.init.ScriptUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class KhmerGrandHall3DMigrationTests {
    private Connection database() throws SQLException {
        Connection connection = DriverManager.getConnection("jdbc:h2:mem:grandhall3d-" + UUID.randomUUID() + ";MODE=MySQL", "sa", "");
        try (var statement = connection.createStatement()) {
            statement.execute("CREATE TABLE templates (template_id BIGINT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255), code VARCHAR(100) UNIQUE, category VARCHAR(50), description VARCHAR(8000), thumbnail_url VARCHAR(255), preview_url VARCHAR(255), is_premium BOOLEAN, price DECIMAL(12,2), currency VARCHAR(3), status VARCHAR(20), sort_order INT, created_at TIMESTAMP, updated_at TIMESTAMP)");
            statement.execute("CREATE TABLE template_event_types (template_id BIGINT REFERENCES templates(template_id), event_type VARCHAR(50), PRIMARY KEY (template_id,event_type))");
            statement.execute("CREATE TABLE template_languages (template_id BIGINT REFERENCES templates(template_id), language_mode VARCHAR(20), PRIMARY KEY (template_id,language_mode))");
        }
        return connection;
    }

    private void migrate(Connection connection) {
        ScriptUtils.executeSqlScript(connection, new ClassPathResource("db/migration/V81__register_khmer_grand_hall_3d_template.sql"));
    }

    private int count(Connection connection, String table) throws SQLException {
        try (var statement = connection.createStatement(); var rows = statement.executeQuery("SELECT COUNT(*) FROM " + table)) {
            rows.next();
            return rows.getInt(1);
        }
    }

    @Test
    void seedsKhmerGrandHall3DAndItsCompatibilityIdempotently() throws SQLException {
        try (var connection = database()) {
            migrate(connection);
            migrate(connection);
            assertEquals(1, count(connection, "templates"));
            assertEquals(1, count(connection, "template_event_types"));
            assertEquals(3, count(connection, "template_languages"));
            try (var statement = connection.createStatement();
                 var rows = statement.executeQuery("SELECT t.code, t.name, t.category, t.description, t.price, t.currency, e.event_type FROM templates t JOIN template_event_types e ON t.template_id=e.template_id")) {
                assertTrue(rows.next());
                assertEquals("khmer-grand-hall-3d", rows.getString("code"));
                assertEquals("LUXURY", rows.getString("category"));
                assertEquals("0.00", rows.getBigDecimal("price").toPlainString());
                assertEquals("USD", rows.getString("currency"));
                assertEquals("WEDDING", rows.getString("event_type"));
                assertTrue(rows.getString("description").contains("\"presetId\":\"KHMER_GRAND_HALL_3D\""));
                assertTrue(rows.getString("description").contains("\"primaryColor\":\"#7A1E2B\""));
            }
        }
    }

    @Test
    void preservesAnExistingAdminRecordAndAnUnrelatedTemplate() throws SQLException {
        try (var connection = database()) {
            try (var statement = connection.createStatement()) {
                statement.execute("INSERT INTO templates (code,name,price,is_premium,status) VALUES ('khmer-grand-hall-3d','Admin custom title',39.00,TRUE,'INACTIVE'),('silk-heritage','Existing template',17.00,TRUE,'ACTIVE')");
            }
            migrate(connection);
            assertEquals(2, count(connection, "templates"));
            try (var statement = connection.createStatement();
                 var rows = statement.executeQuery("SELECT name,price,status FROM templates WHERE code='khmer-grand-hall-3d'")) {
                assertTrue(rows.next());
                assertEquals("Admin custom title", rows.getString("name"));
                assertEquals("39.00", rows.getBigDecimal("price").toPlainString());
                assertEquals("INACTIVE", rows.getString("status"));
            }
        }
    }
}
