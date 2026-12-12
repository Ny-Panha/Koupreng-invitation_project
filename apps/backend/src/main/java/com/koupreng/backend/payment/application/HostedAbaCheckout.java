package com.koupreng.backend.payment.application;

import com.koupreng.backend.payment.infrastructure.config.PaymentProperties;
import java.math.BigDecimal;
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

    private final boolean enabled;
    private final String merchantLink;

    public HostedAbaCheckout(@Value("${app.payment.hosted.enabled:false}") boolean enabled,
            @Value("${app.payment.hosted.merchant-link:}") String merchantLink, PaymentProperties properties) {
        this.enabled = enabled;
        this.merchantLink = merchantLink.strip();
        if (enabled && !VERIFIED_LINK.equals(this.merchantLink)) {
            throw new IllegalStateException("Hosted ABA checkout requires the verified Koupreng merchant link");
        }
        if (enabled && properties.isSubscriptionPayWayTelegramAutoSettleEnabled()) {
            throw new IllegalStateException("Hosted ABA checkout requires manual reconciliation for shared merchant receipts");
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

    public String link() {
        return merchantLink;
    }

    public static String merchantFor(String provider) {
        return PROVIDER.equals(provider) ? MERCHANT : null;
    }
}
