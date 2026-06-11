package com.foodshare.service;

import com.foodshare.entity.*;
import com.foodshare.repository.ReservationRepository;
import com.foodshare.repository.SurplusRepository;
import com.foodshare.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Implements the background jobs from the UML §3.4 system jobs package:
 *
 *   - UC-30: Auto-expire surplus past their expiration date
 *   - UC-31: Smooth trust scores back towards the baseline
 *   - UC-33: Auto-cancel PENDING reservations that have been waiting
 *            too long for the donor's response (24h here)
 *   - Bonus: Warn donors ~3h before their surplus expires
 */
@Service
@EnableScheduling
@RequiredArgsConstructor
@Slf4j
public class ScheduledService {

    private final SurplusRepository surplusRepository;
    private final ReservationRepository reservationRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final TrustScoreService trustScoreService;

    /**
     * Runs every 5 minutes. Expires surplus whose expirationDateTime is past
     * and warns donors about surplus expiring in <3h.
     */
    @Scheduled(fixedDelay = 5 * 60 * 1000L, initialDelay = 30 * 1000L)
    @Transactional
    public void autoExpireSurplus() {
        LocalDateTime now = LocalDateTime.now();

        // 1. Expire anything past its expiration time (only if still in an
        //    "expirable" state — i.e. not already EXPIRED, CANCELLED or PICKED_UP).
        List<SurplusStatus> expirable = List.of(
                SurplusStatus.AVAILABLE,
                SurplusStatus.RESERVED,
                SurplusStatus.WAITING_PICKUP
        );
        List<Surplus> expired = surplusRepository.findAll().stream()
                .filter(s -> expirable.contains(s.getStatus()))
                .filter(s -> s.getExpirationDateTime() != null && s.getExpirationDateTime().isBefore(now))
                .toList();
        for (Surplus s : expired) {
            log.info("Auto-expiring surplus #{} '{}'", s.getId(), s.getTitle());
            // If a reservation is attached, mark it CANCELLED so the state machine stays consistent
            reservationRepository.findFirstBySurplusAndStatusIn(s, List.of(
                    ReservationStatus.PENDING,
                    ReservationStatus.ACCEPTED,
                    ReservationStatus.WAITING_PICKUP
            )).ifPresent(r -> {
                r.setStatus(ReservationStatus.CANCELLED);
                reservationRepository.save(r);
            });
            s.setStatus(SurplusStatus.EXPIRED);
            surplusRepository.save(s);

            notificationService.notify(
                    s.getDonor().getId(),
                    NotificationType.SURPLUS_EXPIRED,
                    "Your surplus expired",
                    "\"" + s.getTitle() + "\" was auto-expired. Mark it complete next time or extend the date.",
                    "/my-surplus"
            );
        }

        // 2. Send warnings for surplus expiring in <3h
        LocalDateTime soon = now.plusHours(3);
        List<Surplus> warning = surplusRepository.findAll().stream()
                .filter(s -> s.getStatus() == SurplusStatus.AVAILABLE)
                .filter(s -> s.getExpirationDateTime() != null
                        && s.getExpirationDateTime().isAfter(now)
                        && s.getExpirationDateTime().isBefore(soon))
                .toList();
        for (Surplus s : warning) {
            // We don't de-dupe warnings; if a donor is spammy that's OK for the demo.
            // A real system would store "last warned at" on the surplus.
            notificationService.notify(
                    s.getDonor().getId(),
                    NotificationType.EXPIRATION_WARNING,
                    "Your surplus expires soon",
                    "\"" + s.getTitle() + "\" will expire in less than 3 hours.",
                    "/my-surplus"
            );
        }
    }

    /**
     * Runs every 30 minutes. Cancels PENDING reservations that the donor
     * has not accepted within 24h.
     */
    @Scheduled(fixedDelay = 30 * 60 * 1000L, initialDelay = 60 * 1000L)
    @Transactional
    public void autoCancelStaleReservations() {
        LocalDateTime cutoff = LocalDateTime.now().minusHours(24);
        List<Reservation> stale = reservationRepository.findAll().stream()
                .filter(r -> r.getStatus() == ReservationStatus.PENDING)
                .filter(r -> r.getCreatedAt() != null && r.getCreatedAt().isBefore(cutoff))
                .toList();
        for (Reservation r : stale) {
            log.info("Auto-cancelling stale reservation #{}", r.getId());
            r.setStatus(ReservationStatus.CANCELLED);
            // Release the surplus
            Surplus s = r.getSurplus();
            if (s.getStatus() == SurplusStatus.RESERVED) {
                s.setStatus(SurplusStatus.AVAILABLE);
                surplusRepository.save(s);
            }
            reservationRepository.save(r);

            notificationService.notify(
                    r.getBeneficiary().getId(),
                    NotificationType.RESERVATION_CANCELLED,
                    "Reservation auto-cancelled",
                    "Your request for \"" + r.getSurplus().getTitle() + "\" expired (no response in 24h).",
                    "/reservations"
            );
            notificationService.notify(
                    r.getDonor().getId(),
                    NotificationType.RESERVATION_CANCELLED,
                    "Pending request auto-cancelled",
                    "You didn't respond to " + r.getBeneficiary().getName() + "'s request within 24h.",
                    "/reservations"
            );
        }
    }

    /**
     * Runs every day at 3:00am. Recomputes every user's trust score
     * by nudging it 5% closer to the baseline.
     */
    @Scheduled(cron = "0 0 3 * * *")
    @Transactional
    public void recomputeTrustScores() {
        log.info("Recomputing trust scores…");
        for (User u : userRepository.findAll()) {
            trustScoreService.recomputeTowardsBaseline(u.getId());
        }
    }
}
