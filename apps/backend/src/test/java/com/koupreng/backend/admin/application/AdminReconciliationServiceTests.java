package com.koupreng.backend.admin.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.koupreng.backend.admin.api.dto.AdminPaymentEvidenceResponse;
import com.koupreng.backend.admin.api.dto.AdminSubscriptionSummaryResponse;
import com.koupreng.backend.payment.domain.PaymentEvidence;
import com.koupreng.backend.payment.domain.PaymentStatus;
import com.koupreng.backend.payment.domain.TemplatePaymentOrder;
import com.koupreng.backend.payment.infrastructure.persistence.PaymentEvidenceRepository;
import com.koupreng.backend.payment.infrastructure.persistence.TemplatePaymentOrderRepository;
import com.koupreng.backend.shared.exception.ApiException;
import com.koupreng.backend.subscription.domain.Subscription;
import com.koupreng.backend.subscription.domain.SubscriptionPackage;
import com.koupreng.backend.subscription.infrastructure.persistence.SubscriptionRepository;
import com.koupreng.backend.user.domain.AppUser;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class AdminReconciliationServiceTests {

    @Test
    void buildsEvidenceAndCompetingSignalsForPendingTemplateOrder() {
        TemplatePaymentOrderRepository orderRepo = mock(TemplatePaymentOrderRepository.class);
        SubscriptionRepository subRepo = mock(SubscriptionRepository.class);
        PaymentEvidenceRepository evidenceRepo = mock(PaymentEvidenceRepository.class);

        AppUser customer = new AppUser();
        customer.setId(42L);
        customer.setFullName("Sokha Chan");
        customer.setEmail("sokha@example.com");

        TemplatePaymentOrder order = new TemplatePaymentOrder();
        order.setOrderCode("KPR-TMP-101");
        order.setUser(customer);
        order.setTemplateName("Khmer Celestial");
        order.setAmount(new BigDecimal("15.00"));
        order.setCurrency("USD");
        order.setStatus(PaymentStatus.PAID_PENDING_REVIEW);
        order.setProvider("ABA_PAYWAY_STATIC_TELEGRAM");
        order.setExpiresAt(Instant.now().plusSeconds(3600));

        TemplatePaymentOrder competingOrder = new TemplatePaymentOrder();
        competingOrder.setOrderCode("KPR-TMP-102");
        competingOrder.setAmount(new BigDecimal("15.00"));
        competingOrder.setCurrency("USD");
        competingOrder.setStatus(PaymentStatus.PENDING);
        competingOrder.setExpiresAt(Instant.now().plusSeconds(3600));

        PaymentEvidence candidate = new PaymentEvidence();
        candidate.setTransactionId("ABA-TX-9988");
        candidate.setAmount(new BigDecimal("15.00"));
        candidate.setCurrency("USD");
        candidate.setPayerName("SOKHA CHAN");
        candidate.setPayerLast3("789");
        candidate.setTrusted(true);
        candidate.setOutcome("RECEIVED");

        when(orderRepo.findByOrderCode("KPR-TMP-101")).thenReturn(Optional.of(order));
        when(orderRepo.findByStatusInOrderByCreatedAtDesc(List.of(PaymentStatus.PENDING, PaymentStatus.PAID_PENDING_REVIEW)))
                .thenReturn(List.of(order, competingOrder));
        when(subRepo.findAll()).thenReturn(List.of());
        when(evidenceRepo.findFirstByOrderCode("KPR-TMP-101")).thenReturn(Optional.empty());
        when(evidenceRepo.findByAmountAndCurrencyOrderByReceivedAtDesc(new BigDecimal("15.00"), "USD"))
                .thenReturn(List.of(candidate));

        AdminReconciliationService service = new AdminReconciliationService(orderRepo, subRepo, evidenceRepo);
        AdminPaymentEvidenceResponse result = service.getPaymentEvidence(" kpr-tmp-101 ");

        assertThat(result.orderCode()).isEqualTo("KPR-TMP-101");
        assertThat(result.itemType()).isEqualTo("TEMPLATE");
        assertThat(result.customerEmail()).isEqualTo("sokha@example.com");
        assertThat(result.competingPendingCount()).isEqualTo(1L);
        assertThat(result.candidateSignals()).hasSize(1);
        assertThat(result.candidateSignals().get(0).transactionId()).isEqualTo("ABA-TX-9988");
    }

    @Test
    void listsSubscriptionsWithSafeSnapshotFallback() {
        TemplatePaymentOrderRepository orderRepo = mock(TemplatePaymentOrderRepository.class);
        SubscriptionRepository subRepo = mock(SubscriptionRepository.class);
        PaymentEvidenceRepository evidenceRepo = mock(PaymentEvidenceRepository.class);

        AppUser user = new AppUser();
        user.setId(9L);
        user.setFullName("Dara Kim");
        user.setEmail("dara@example.com");

        SubscriptionPackage plan = new SubscriptionPackage();
        plan.setId(3L);
        plan.setCode("PRO");
        plan.setPackageName("Pro");

        Subscription sub = new Subscription();
        sub.setId(77L);
        sub.setUser(user);
        sub.setSubscriptionPackage(plan);
        sub.setBenefitsSnapshot("{broken-json");
        sub.setOrderCode("SUB-PRO-77");
        sub.setAmount(new BigDecimal("169.00"));
        sub.setCurrency("USD");
        sub.setStatus("ACTIVE");
        sub.setPaymentStatus("PAID");
        sub.setActive(true);

        when(subRepo.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(sub));

        AdminReconciliationService service = new AdminReconciliationService(orderRepo, subRepo, evidenceRepo);
        List<AdminSubscriptionSummaryResponse> rows = service.listSubscriptions();

        assertThat(rows).hasSize(1);
        assertThat(rows.get(0).packageCode()).isEqualTo("PRO");
        assertThat(rows.get(0).orderCode()).isEqualTo("SUB-PRO-77");
        assertThat(rows.get(0).source()).isEqualTo("SUBSCRIPTION_ORDER");
    }

    @Test
    void throwsNotFoundForMissingOrderCode() {
        TemplatePaymentOrderRepository orderRepo = mock(TemplatePaymentOrderRepository.class);
        SubscriptionRepository subRepo = mock(SubscriptionRepository.class);
        PaymentEvidenceRepository evidenceRepo = mock(PaymentEvidenceRepository.class);
        when(orderRepo.findByOrderCode("MISSING-1")).thenReturn(Optional.empty());
        when(subRepo.findByOrderCode("MISSING-1")).thenReturn(Optional.empty());

        AdminReconciliationService service = new AdminReconciliationService(orderRepo, subRepo, evidenceRepo);
        assertThatThrownBy(() -> service.getPaymentEvidence("missing-1"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Payment order not found");
    }
}
