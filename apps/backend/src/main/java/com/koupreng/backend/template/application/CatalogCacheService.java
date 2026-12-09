package com.koupreng.backend.template.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Instant;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicReference;

@Service
public class CatalogCacheService {

    private final AtomicLong version = new AtomicLong(1L);
    private final AtomicReference<Instant> lastModified = new AtomicReference<>(Instant.now());

    public long currentVersion() {
        return version.get();
    }

    public Instant lastModified() {
        return lastModified.get();
    }

    public String eTag() {
        return "\"catalog-v" + version.get() + "\"";
    }

    public long invalidateAfterCommit() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    bump();
                }
            });
            return version.get() + 1L;
        }
        return bump();
    }

    private long bump() {
        lastModified.set(Instant.now());
        return version.incrementAndGet();
    }
}
