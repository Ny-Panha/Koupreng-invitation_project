package com.koupreng.backend.subscription.infrastructure.persistence;

import com.koupreng.backend.subscription.domain.Subscription;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.math.BigDecimal;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {

    List<Subscription> findByUserIdOrderByCreatedAtDesc(Long userId);

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = {"user", "subscriptionPackage"})
    List<Subscription> findAllByOrderByCreatedAtDesc();

    boolean existsByOrderCode(String orderCode);

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = "subscriptionPackage")
    @Query("""
            select s
            from Subscription s
            where s.user.id = :userId
              and (s.isActive = true or (s.status = 'SCHEDULED' and s.grantSource = 'ADMIN_GRANT' and s.startDate <= :now))
              and (s.endDate is null or s.endDate > :now)
            order by case when s.paymentStatus = 'PAID' then 0 else 1 end, s.startDate desc, s.id desc
            """)
    List<Subscription> findActiveForUser(@Param("userId") Long userId, @Param("now") Instant now);

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = {"user", "subscriptionPackage"})
    @Query("""
            SELECT s FROM Subscription s
            WHERE s.user.id IN :userIds
              AND (s.isActive = true OR (s.status = 'SCHEDULED' AND s.grantSource = 'ADMIN_GRANT' AND s.startDate <= :now))
              AND (s.endDate IS NULL OR s.endDate > :now)
            ORDER BY CASE WHEN s.paymentStatus = 'PAID' THEN 0 ELSE 1 END, s.startDate DESC, s.id DESC
            """)
    List<Subscription> findCurrentForDirectory(@Param("userIds") List<Long> userIds, @Param("now") Instant now);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Subscription s where s.user.id = :userId and s.activeSlot = 1 order by s.id")
    List<Subscription> findActiveFlagForUserForUpdate(@Param("userId") Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select s from Subscription s where s.user.id = :userId
              and (s.activeSlot = 1 or (s.status = 'SCHEDULED' and s.grantSource = 'ADMIN_GRANT' and s.endDate > :now))
            order by case when s.paymentStatus = 'PAID' then 0 else 1 end, s.startDate desc, s.id desc
            """)
    List<Subscription> findGrantLifecycleForUpdate(@Param("userId") Long userId, @Param("now") Instant now);

    @org.springframework.data.jpa.repository.Modifying
    @Query("""
            update Subscription s set s.status = 'EXPIRED', s.paymentStatus = 'EXPIRED'
            where s.paymentStatus = 'PENDING' and s.status = 'PENDING_PAYMENT'
              and s.paymentExpiresAt <= :now
              and (s.provider is null or s.provider <> :hostedProvider)
            """)
    int expirePendingPayments(@Param("now") Instant now, @Param("hostedProvider") String hostedProvider);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select s from Subscription s where s.provider = :provider
              and s.paymentStatus = 'PENDING' and s.status = 'PENDING_PAYMENT' and s.paymentExpiresAt <= :now
            order by s.paymentExpiresAt, s.id
            """)
    List<Subscription> findExpiredHosted(@Param("provider") String provider, @Param("now") Instant now,
            org.springframework.data.domain.Pageable limit);

    Optional<Subscription> findByOrderCode(String orderCode);

    boolean existsByProvider(String provider);

    Optional<Subscription> findByOrderCodeAndUserId(String orderCode, Long userId);

    Optional<Subscription> findByPaywayTransactionId(String paywayTransactionId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Subscription s where s.orderCode = :orderCode")
    Optional<Subscription> findForUpdateByOrderCode(@Param("orderCode") String orderCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Subscription s where s.paywayTransactionId = :transactionId")
    Optional<Subscription> findForUpdateByPaywayTransactionId(@Param("transactionId") String transactionId);

                @Query("""
                                                select s.user.id as userId,
                                                        s.createdAt as createdAt,
                                                        s.endDate as endDate,
                                                        s.isActive as active,
                                                        s.status as status,
                                                        s.paymentStatus as paymentStatus,
                                                        s.orderCode as reference,
                                                        s.amount as amount,
                                                        s.paidAmount as paidAmount,
                                                        s.currency as currency,
                                                        s.provider as provider,
                                                        s.subscriptionPackage.packageName as packageName,
                                                        s.subscriptionPackage.code as packageCode,
                                                        s.subscriptionPackage.price as packagePrice
                                                from Subscription s
                                                order by s.user.id, s.createdAt
                                                """)
                List<PlatformMetricsRow> findPlatformMetrics();

                interface PlatformMetricsRow {
                                Long getUserId();
                                Instant getCreatedAt();
                                Instant getEndDate();
                                Boolean getActive();
                                String getStatus();
                                String getPaymentStatus();
                                String getReference();
                                BigDecimal getAmount();
                                BigDecimal getPaidAmount();
                                String getCurrency();
                                String getProvider();
                                String getPackageName();
                                String getPackageCode();
                                BigDecimal getPackagePrice();
                }

    // Retain candidates inside the bank minute so an ambiguous competing checkout still blocks settlement.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select s from Subscription s
            where s.provider = 'ABA_PAYWAY_STATIC_TELEGRAM'
              and s.currency = :currency and s.amount = :amount and s.payerAccountLast3 = :suffix
              and s.createdAt < :minuteEnd and s.createdAt <= :postedAt and s.paymentExpiresAt > :bankMinute
              and (s.paymentStatus in ('PENDING', 'EXPIRED')
                   or (s.paymentStatus = 'PAID' and s.confirmedAt >= :bankMinute))
            order by s.id
            """)
    List<Subscription> findPayWayCandidatesForUpdate(@Param("currency") String currency,
            @Param("amount") BigDecimal amount, @Param("suffix") String suffix,
            @Param("bankMinute") Instant bankMinute, @Param("minuteEnd") Instant minuteEnd,
            @Param("postedAt") Instant postedAt);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select s
            from Subscription s
            where s.paymentStatus = 'PENDING'
              and s.status = 'PENDING_PAYMENT'
              and (s.provider is null or s.provider <> 'ABA_WEB_CHECKOUT')
              and s.currency = :currency
              and s.amount = :amount
              and s.payerAccountLast3 = :payerAccountLast3
              and s.paymentExpiresAt > :now
            order by s.id asc
            """)
    List<Subscription> findPendingMatchesForUpdate(
            @Param("currency") String currency,
            @Param("amount") BigDecimal amount,
            @Param("payerAccountLast3") String payerAccountLast3,
            @Param("now") Instant now
    );
}
