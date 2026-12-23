package com.koupreng.backend.shared.config;

import org.hibernate.dialect.RowLockStrategy;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

class TiDbDialectTests {

    @Test
    void emitsPlainForUpdateWithoutAliasClause() {
        TiDbDialect dialect = new TiDbDialect();

        assertEquals(" for update", dialect.getForUpdateString("au1_0"));
        assertEquals(" for update", dialect.getWriteLockString("s1_0", -1));
        assertEquals(RowLockStrategy.NONE, dialect.getLockingSupport().getMetadata().getWriteRowLockStrategy());
        assertFalse(dialect.supportsAliasLocks());
        assertFalse(dialect.supportsInsertReturning());
    }
}
