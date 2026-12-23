package com.koupreng.backend.shared.config;

import jakarta.persistence.Timeout;
import org.hibernate.dialect.DatabaseVersion;
import org.hibernate.dialect.MySQLDialect;
import org.hibernate.dialect.RowLockStrategy;
import org.hibernate.dialect.lock.internal.MySQLLockingSupport;
import org.hibernate.dialect.lock.spi.ConnectionLockTimeoutStrategy;
import org.hibernate.dialect.lock.spi.LockTimeoutType;
import org.hibernate.dialect.lock.spi.LockingSupport;
import org.hibernate.dialect.lock.spi.OuterJoinLockingType;

/**
 * MySQL 8-compatible Hibernate 7 dialect for TiDB Cloud.
 * TiDB rejects Hibernate 7's {@code FOR UPDATE OF <alias>} syntax with error 1146
 * ("Table '&lt;alias&gt;' doesn't exist"), so this dialect emits plain {@code FOR UPDATE}.
 */
public class TiDbDialect extends MySQLDialect {

    private final LockingSupport lockingSupport;

    public TiDbDialect() {
        this(DatabaseVersion.make(8, 0));
    }

    public TiDbDialect(DatabaseVersion version) {
        super(version);
        MySQLLockingSupport base = new MySQLLockingSupport(version);
        LockingSupport.Metadata metadata = new LockingSupport.Metadata() {
            @Override
            public LockTimeoutType getLockTimeoutType(Timeout timeout) {
                return base.getLockTimeoutType(timeout);
            }

            @Override
            public RowLockStrategy getWriteRowLockStrategy() {
                return RowLockStrategy.NONE;
            }

            @Override
            public OuterJoinLockingType getOuterJoinLockingType() {
                return OuterJoinLockingType.FULL;
            }

            @Override
            public boolean supportsWait() {
                return base.supportsWait();
            }

            @Override
            public boolean supportsNoWait() {
                return base.supportsNoWait();
            }

            @Override
            public boolean supportsSkipLocked() {
                return base.supportsSkipLocked();
            }
        };
        this.lockingSupport = new LockingSupport() {
            @Override
            public Metadata getMetadata() {
                return metadata;
            }

            @Override
            public ConnectionLockTimeoutStrategy getConnectionLockTimeoutStrategy() {
                return base.getConnectionLockTimeoutStrategy();
            }
        };
    }

    @Override
    public LockingSupport getLockingSupport() {
        return lockingSupport;
    }

    @Override
    protected boolean supportsAliasLocks() {
        return false;
    }
}
