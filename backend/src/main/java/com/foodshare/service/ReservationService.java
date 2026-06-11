package com.foodshare.service;

import com.foodshare.dto.ReservationDtos.*;
import com.foodshare.entity.*;
import com.foodshare.repository.ReservationRepository;
import com.foodshare.repository.SurplusRepository;
import com.foodshare.repository.UserRepository;
import com.foodshare.entity.NotificationType;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Implements the reservation state machine described in the UML document.
 *
 *   PENDING  --accept()-->  ACCEPTED  --complete()-->  COMPLETED
 *      |                     |
 *      | reject()            | confirmPickup()  (sets Surplus → WAITING_PICKUP)
 *      v                     v
 *   REJECTED              WAITING_PICKUP --complete()--> PICKED_UP
 *      (final)
 *
 *   cancel() can be called by the beneficiary on PENDING or ACCEPTED reservations.
 *   Surplus is set back to AVAILABLE on cancel / reject, so other users can
 *   reserve it again.
 */
@Service
@RequiredArgsConstructor
public class ReservationService {

    private static final List<ReservationStatus> ACTIVE_STATUSES = List.of(
            ReservationStatus.PENDING,
            ReservationStatus.ACCEPTED,
            ReservationStatus.WAITING_PICKUP
    );

    private final ReservationRepository reservationRepository;
    private final SurplusRepository surplusRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final TrustScoreService trustScoreService;

    // --------------- Queries ---------------

    @Transactional(readOnly = true)
    public List<ReservationResponse> listMine(Long userId) {
        User user = getUserOrThrow(userId);
        return reservationRepository.findByBeneficiaryOrderByCreatedAtDesc(user)
                .stream()
                .map(ReservationResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> listReceived(Long userId) {
        User user = getUserOrThrow(userId);
        return reservationRepository.findByDonorOrderByCreatedAtDesc(user)
                .stream()
                .map(ReservationResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ReservationResponse getById(Long userId, Long id) {
        Reservation r = getReservationOrThrow(id);
        // Only donor or beneficiary may see a reservation
        if (!r.getDonor().getId().equals(userId) && !r.getBeneficiary().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your reservation");
        }
        return ReservationResponse.from(r);
    }

    // --------------- Mutations ---------------

    /** UC-13 — Beneficiary creates a reservation. */
    @Transactional
    public ReservationResponse create(Long userId, Long surplusId, CreateReservationRequest req) {
        User beneficiary = getUserOrThrow(userId);
        Surplus surplus = surplusRepository.findById(surplusId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Surplus not found"));

        if (surplus.getDonor().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You cannot reserve your own surplus");
        }
        if (surplus.getStatus() != SurplusStatus.AVAILABLE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Surplus is not available (current status: " + surplus.getStatus() + ")");
        }
        // Belt-and-braces: the DB partial unique index would also catch a race.
        reservationRepository.findFirstBySurplusAndStatusIn(surplus, ACTIVE_STATUSES)
                .ifPresent(existing -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "This surplus already has an active reservation");
                });

        Reservation r = Reservation.builder()
                .surplus(surplus)
                .beneficiary(beneficiary)
                .donor(surplus.getDonor())
                .status(ReservationStatus.PENDING)
                .message(req == null ? null : req.message())
                .build();

        // Lock the surplus to RESERVED immediately so it disappears from Discover.
        surplus.setStatus(SurplusStatus.RESERVED);
        surplusRepository.save(surplus);

        r = reservationRepository.save(r);

        // Notify the donor
        notificationService.notify(
                surplus.getDonor().getId(),
                NotificationType.NEW_RESERVATION,
                "New reservation request",
                beneficiary.getName() + " wants to reserve \"" + surplus.getTitle() + "\"",
                "/reservations"
        );

        return ReservationResponse.from(r);
    }

    /** UC-14 — Donor accepts a pending reservation. */
    @Transactional
    public ReservationResponse accept(Long userId, Long id) {
        Reservation r = getReservationOrThrow(id);
        ensureDonor(r, userId);
        if (r.getStatus() != ReservationStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only PENDING reservations can be accepted (current: " + r.getStatus() + ")");
        }
        r.setStatus(ReservationStatus.ACCEPTED);
        r = reservationRepository.save(r);

        notificationService.notify(
                r.getBeneficiary().getId(),
                NotificationType.RESERVATION_ACCEPTED,
                "Your reservation was accepted",
                r.getDonor().getName() + " accepted your request for \"" + r.getSurplus().getTitle() + "\"",
                "/reservations"
        );

        return ReservationResponse.from(r);
    }

    /** UC-14 — Donor rejects a pending reservation. Surplus goes back to AVAILABLE. */
    @Transactional
    public ReservationResponse reject(Long userId, Long id) {
        Reservation r = getReservationOrThrow(id);
        ensureDonor(r, userId);
        if (r.getStatus() != ReservationStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only PENDING reservations can be rejected (current: " + r.getStatus() + ")");
        }
        r.setStatus(ReservationStatus.REJECTED);
        releaseSurplus(r.getSurplus());
        r = reservationRepository.save(r);

        notificationService.notify(
                r.getBeneficiary().getId(),
                NotificationType.RESERVATION_REJECTED,
                "Your reservation was declined",
                r.getDonor().getName() + " couldn't accept your request for \"" + r.getSurplus().getTitle() + "\"",
                "/reservations"
        );

        return ReservationResponse.from(r);
    }

    /** UC-15 — Beneficiary cancels. Allowed on PENDING or ACCEPTED. */
    @Transactional
    public ReservationResponse cancel(Long userId, Long id) {
        Reservation r = getReservationOrThrow(id);
        ensureBeneficiary(r, userId);
        if (r.getStatus() != ReservationStatus.PENDING && r.getStatus() != ReservationStatus.ACCEPTED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This reservation can no longer be cancelled (current: " + r.getStatus() + ")");
        }
        r.setStatus(ReservationStatus.CANCELLED);
        releaseSurplus(r.getSurplus());
        r = reservationRepository.save(r);

        notificationService.notify(
                r.getDonor().getId(),
                NotificationType.RESERVATION_CANCELLED,
                "Reservation cancelled",
                r.getBeneficiary().getName() + " cancelled their reservation for \"" + r.getSurplus().getTitle() + "\"",
                "/reservations"
        );
        trustScoreService.onReservationCancelled(userId);

        return ReservationResponse.from(r);
    }

    /**
     * UC-16 — Beneficiary confirms the pickup. Surplus goes from RESERVED → WAITING_PICKUP.
     * (Optional transition in the UML; we support it so the donor knows the beneficiary is on the way.)
     */
    @Transactional
    public ReservationResponse confirmPickup(Long userId, Long id) {
        Reservation r = getReservationOrThrow(id);
        ensureBeneficiary(r, userId);
        if (r.getStatus() != ReservationStatus.ACCEPTED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only ACCEPTED reservations can confirm pickup (current: " + r.getStatus() + ")");
        }
        r.setStatus(ReservationStatus.WAITING_PICKUP);
        r.setPickupConfirmedAt(LocalDateTime.now());
        r.getSurplus().setStatus(SurplusStatus.WAITING_PICKUP);
        surplusRepository.save(r.getSurplus());
        r = reservationRepository.save(r);

        notificationService.notify(
                r.getDonor().getId(),
                NotificationType.PICKUP_CONFIRMED,
                "Pickup confirmed",
                r.getBeneficiary().getName() + " is on the way for \"" + r.getSurplus().getTitle() + "\"",
                "/reservations"
        );

        return ReservationResponse.from(r);
    }

    /**
     * UC-17 — Donor marks the transaction as completed. The surplus is now PICKED_UP.
     */
    @Transactional
    public ReservationResponse complete(Long userId, Long id) {
        Reservation r = getReservationOrThrow(id);
        ensureDonor(r, userId);
        if (r.getStatus() != ReservationStatus.ACCEPTED && r.getStatus() != ReservationStatus.WAITING_PICKUP) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This reservation cannot be completed (current: " + r.getStatus() + ")");
        }
        r.setStatus(ReservationStatus.COMPLETED);
        r.setCompletedAt(LocalDateTime.now());
        r.getSurplus().setStatus(SurplusStatus.PICKED_UP);
        surplusRepository.save(r.getSurplus());
        r = reservationRepository.save(r);

        // Both sides earn a small trust bonus
        trustScoreService.onReservationCompleted(r.getDonor().getId(), r.getBeneficiary().getId());

        notificationService.notify(
                r.getBeneficiary().getId(),
                NotificationType.PICKUP_COMPLETED,
                "Pickup completed",
                r.getDonor().getName() + " marked your pickup as complete. Thank you!",
                "/reservations"
        );

        return ReservationResponse.from(r);
    }

    // --------------- Helpers ---------------

    private void releaseSurplus(Surplus s) {
        if (s.getStatus() == SurplusStatus.RESERVED || s.getStatus() == SurplusStatus.WAITING_PICKUP) {
            s.setStatus(SurplusStatus.AVAILABLE);
            surplusRepository.save(s);
        }
    }

    private Reservation getReservationOrThrow(Long id) {
        return reservationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reservation not found"));
    }

    private User getUserOrThrow(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }

    private void ensureDonor(Reservation r, Long userId) {
        if (!r.getDonor().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the donor can perform this action");
        }
    }

    private void ensureBeneficiary(Reservation r, Long userId) {
        if (!r.getBeneficiary().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the beneficiary can perform this action");
        }
    }
}
