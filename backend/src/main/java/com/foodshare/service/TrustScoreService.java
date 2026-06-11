package com.foodshare.service;

import com.foodshare.entity.User;
import com.foodshare.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Trust score arithmetic.
 *
 * Start: 5.00 (new users)
 * Bump up on each completed transaction (+0.05 per side, capped at 5.00)
 * Bump down on reports or no-shows (out of scope for this increment)
 *
 * The score is recomputed on every relevant event, and a nightly job
 * smooths it towards a baseline (see ScheduledService).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class TrustScoreService {

    private static final BigDecimal MIN = new BigDecimal("1.00");
    private static final BigDecimal MAX = new BigDecimal("5.00");
    private static final BigDecimal DEFAULT = new BigDecimal("5.00");
    private static final BigDecimal COMPLETED_BONUS = new BigDecimal("0.05");
    private static final BigDecimal CANCELLED_PENALTY = new BigDecimal("0.10");

    private final UserRepository userRepository;

    @Transactional
    public void onReservationCompleted(Long donorId, Long beneficiaryId) {
        bump(donorId, COMPLETED_BONUS);
        bump(beneficiaryId, COMPLETED_BONUS);
    }

    @Transactional
    public void onReservationCancelled(Long beneficiaryId) {
        // Penalise the canceller only for ACTIVE cancellations
        bump(beneficiaryId, CANCELLED_PENALTY.negate());
    }

    /**
     * Recomputes a single user's score: bring it back towards 5.00 by a
     * tiny amount each night. This prevents the score from drifting
     * monotonically in either direction.
     */
    @Transactional
    public void recomputeTowardsBaseline(Long userId) {
        User u = userRepository.findById(userId).orElse(null);
        if (u == null) return;
        BigDecimal current = u.getTrustScore() == null ? DEFAULT : u.getTrustScore();
        BigDecimal baseline = DEFAULT;
        BigDecimal diff = current.subtract(baseline);
        // Move 5% closer to the baseline
        BigDecimal adjustment = diff.multiply(new BigDecimal("0.05")).negate();
        BigDecimal next = current.add(adjustment).setScale(2, RoundingMode.HALF_UP);
        next = next.max(MIN).min(MAX);
        if (next.compareTo(current) != 0) {
            u.setTrustScore(next);
            userRepository.save(u);
        }
    }

    private void bump(Long userId, BigDecimal delta) {
        if (userId == null) return;
        User u = userRepository.findById(userId).orElse(null);
        if (u == null) return;
        BigDecimal current = u.getTrustScore() == null ? DEFAULT : u.getTrustScore();
        BigDecimal next = current.add(delta).setScale(2, RoundingMode.HALF_UP);
        next = next.max(MIN).min(MAX);
        u.setTrustScore(next);
        userRepository.save(u);
        log.debug("Trust score for user {}: {} -> {} ({}{})", userId, current, next, delta.signum() >= 0 ? "+" : "", delta);
    }
}
