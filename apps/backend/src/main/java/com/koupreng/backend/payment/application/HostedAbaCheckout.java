package com.koupreng.backend.payment.application;

import com.koupreng.backend.payment.infrastructure.config.PaymentProperties;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.text.Normalizer;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * The public Payment Link supports a customer handoff. ABA owns all interaction on its page.
 */
@Component
public class HostedAbaCheckout {
    public static final String PROVIDER = "ABA_WEB_CHECKOUT";
    public static final String MERCHANT = "KOEURNG VIREAK";
    public static final String CURRENCY = "USD";
    private static final String VERIFIED_LINK = "https://link.payway.com.kh/ABAPAYC8600402j";
    private static final Pattern REFERENCE =
            Pattern.compile("KPR-(EVT[0-9]{9,10}|SUB[0-9]{10})-[A-F0-9]{32}");

    private final boolean enabled;
    private final boolean telegramAutoSettlement;
    private final String merchantLink;

    public HostedAbaCheckout(@Value("${app.payment.hosted.enabled:false}") boolean enabled,
            @Value("${app.payment.hosted.merchant-link:}") String merchantLink,
            @Value("${app.payment.hosted.telegram-auto-settle-enabled:false}") boolean telegramAutoSettlement,
            PaymentProperties properties) {
        this.enabled = enabled;
        this.telegramAutoSettlement = telegramAutoSettlement;
        this.merchantLink = merchantLink.strip();
        if (enabled && !VERIFIED_LINK.equals(this.merchantLink)) {
            throw new IllegalStateException("Hosted ABA checkout requires the verified Koupreng merchant link");
        }
        if (enabled && properties.isSubscriptionPayWayTelegramAutoSettleEnabled()) {
            throw new IllegalStateException("Hosted ABA checkout requires disabling legacy fixed-link Telegram auto-settlement");
        }
        if (telegramAutoSettlement && (!enabled || properties.getAdminSecret().length() < 32
                || !properties.getTelegramGroupIds().matches("-[0-9]+(\\s*,\\s*-[0-9]+)*")
                || !properties.getTelegramPaymentBotIds().matches("[0-9]+(\\s*,\\s*[0-9]+)*"))) {
            throw new IllegalStateException("Hosted ABA automatic settlement requires the verified link and dedicated Telegram credentials");
        }
    }

    public boolean supports(String currency, BigDecimal price) {
        return enabled && CURRENCY.equals(currency) && price != null && price.signum() > 0;
    }

    public boolean enabled() {
        return enabled;
    }

    public boolean configured() {
        return VERIFIED_LINK.equals(merchantLink);
    }

    public boolean telegramAutoSettlement() {
        return telegramAutoSettlement;
    }

    public String paymentNote(String orderCode) {
        if (!telegramAutoSettlement) return orderCode;
        return "KPR-" + orderCode + "-" + UUID.randomUUID().toString().replace("-", "").toUpperCase(Locale.ROOT);
    }

    public static String orderFromReference(String reference) {
        if (reference == null) return null;
        var match = REFERENCE.matcher(reference);
        return match.matches() ? match.group(1) : null;
    }

    public static String payerFingerprint(String name, String suffix, BigDecimal amount, String currency) {
        String normalized = Normalizer.normalize(name, Normalizer.Form.NFC)
                .replaceAll("(?U)\\s+", " ").strip().toUpperCase(Locale.ROOT);
        String key = normalized + '\0' + suffix + '\0' + amount.stripTrailingZeros().toPlainString() + '\0' + currency;
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(key.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException unavailable) {
            throw new IllegalStateException("SHA-256 is required", unavailable);
        }
    }

    public String link() {
        return merchantLink;
    }

    public static String merchantFor(String provider) {
        return PROVIDER.equals(provider) ? MERCHANT : null;
    }
}
