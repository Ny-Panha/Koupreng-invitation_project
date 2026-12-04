package com.koupreng.backend.shared.persistence.migration;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertTrue;

class GoldenResidenceMigrationTests {

    private static final Path WISH_MIGRATION = Path.of(
            "src/main/resources/db/migration/V64__housewarming_wish_approval.sql"
    );
    private static final Path TEMPLATE_MIGRATION = Path.of(
            "src/main/resources/db/migration/V65__register_golden_residence_template.sql"
    );

    @Test
    void addsWishApprovalColumnsAndRegistersGoldenResidenceForHousewarming() throws IOException {
        String wishSql = Files.readString(WISH_MIGRATION);
        String templateSql = Files.readString(TEMPLATE_MIGRATION);

        assertTrue(wishSql.contains("wish_public_consent"));
        assertTrue(wishSql.contains("wish_approved"));

        assertTrue(templateSql.contains("'housewarming-golden-residence'"));
        assertTrue(templateSql.contains("'HOUSEWARMING'"));
        assertTrue(templateSql.contains("\"presetId\":\"GOLDEN_RESIDENCE\""));
        assertTrue(templateSql.contains("\"openingStyle\":\"golden-residence-door\""));
    }
}
