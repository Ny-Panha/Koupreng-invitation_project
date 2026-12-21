package com.koupreng.backend.payment.infrastructure.persistence;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PaymentCheckoutKeys {
    private final JdbcTemplate jdbc;

    public PaymentCheckoutKeys(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Entry lock(long userId, String key, String purpose, long productId) {
        jdbc.update("""
                INSERT INTO payment_checkout_keys (user_id, request_key, purpose, product_id)
                VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE request_key = request_key
                """, userId, key, purpose, productId);
        return jdbc.queryForObject("""
                SELECT purpose, product_id, order_code FROM payment_checkout_keys
                WHERE user_id = ? AND request_key = ? FOR UPDATE
                """, (row, index) -> new Entry(row.getString("purpose"), row.getLong("product_id"),
                row.getString("order_code")), userId, key);
    }

    public void associate(long userId, String key, String orderCode) {
        jdbc.update("UPDATE payment_checkout_keys SET order_code = ? WHERE user_id = ? AND request_key = ?",
                orderCode, userId, key);
    }

    public record Entry(String purpose, long productId, String orderCode) { }
}
