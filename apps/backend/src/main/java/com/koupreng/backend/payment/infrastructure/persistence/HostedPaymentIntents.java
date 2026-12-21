package com.koupreng.backend.payment.infrastructure.persistence;

import com.koupreng.backend.payment.application.HostedAbaCheckout;
import com.koupreng.backend.shared.exception.ApiException;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** One active checkout per payer tuple across both product types. The tuple is only a matching hint. */
@Repository
public class HostedPaymentIntents {
    private final JdbcTemplate jdbc;

    public HostedPaymentIntents(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void reserve(String code, String name, String suffix, BigDecimal amount, String currency,
            Instant createdAt, Instant expiresAt) {
        if (name == null || name.isBlank() || name.length() > 120 || name.codePoints().anyMatch(Character::isISOControl)
                || suffix == null || !suffix.matches("[0-9]{3}")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PAYMENT_PAYER_DETAILS_REQUIRED",
                    "Enter the full ABA account name and its last three digits");
        }
        String fingerprint = HostedAbaCheckout.payerFingerprint(name, suffix, amount, currency);
        jdbc.update("""
                UPDATE hosted_payment_intents SET active_fingerprint = NULL
                WHERE active_fingerprint = ? AND expires_at <= ?
                """, fingerprint, Timestamp.from(createdAt));
        try {
            jdbc.update("""
                    INSERT INTO hosted_payment_intents (order_code, payer_fingerprint, active_fingerprint, created_at, expires_at)
                    VALUES (?, ?, ?, ?, ?)
                    """, code, fingerprint, fingerprint, Timestamp.from(createdAt), Timestamp.from(expiresAt));
        } catch (DuplicateKeyException duplicate) {
            throw new ApiException(HttpStatus.CONFLICT, "HOSTED_PAYER_CHECKOUT_OPEN",
                    "This payer already has an open checkout for the same amount and currency");
        }
    }

    public void close(String code) {
        jdbc.update("UPDATE hosted_payment_intents SET active_fingerprint = NULL WHERE order_code = ?", code);
    }

    public int countCandidates(String fingerprint, Instant bankMinute) {
        return jdbc.queryForObject("""
                SELECT COUNT(*) FROM (
                    SELECT order_code FROM hosted_payment_intents
                    WHERE payer_fingerprint = ? AND created_at < ? AND expires_at > ?
                    LIMIT 2
                ) candidates
                """, Integer.class, fingerprint, Timestamp.from(bankMinute.plusSeconds(60)), Timestamp.from(bankMinute));
    }

    public Optional<Intent> find(String code) {
        return jdbc.query("""
                SELECT payer_fingerprint, created_at, expires_at, lookup_transaction_id, lookup_approval_code
                FROM hosted_payment_intents WHERE order_code = ?
                """, (row, index) -> new Intent(row.getString("payer_fingerprint"),
                row.getTimestamp("created_at").toInstant(), row.getTimestamp("expires_at").toInstant(),
                row.getString("lookup_transaction_id"), row.getString("lookup_approval_code")), code).stream().findFirst();
    }

    public void storeLookup(String code, String transactionId, String approvalCode) {
        jdbc.update("""
                UPDATE hosted_payment_intents SET lookup_transaction_id = ?, lookup_approval_code = ?
                WHERE order_code = ?
                """, transactionId, approvalCode, code);
    }

    public record Intent(String fingerprint, Instant createdAt, Instant expiresAt, String transactionId, String approvalCode) { }
}
