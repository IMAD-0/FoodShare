package com.foodshare.entity;

/**
 * Lifecycle of a reservation.
 *
 *   PENDING          → beneficiary asked, donor hasn't answered
 *   ACCEPTED         → donor accepted, pickup will happen
 *   REJECTED         → donor refused (final)
 *   CANCELLED        → beneficiary gave up (final)
 *   COMPLETED        → pickup happened (final)
 *   NO_SHOW          → beneficiary didn't show up (final, optional)
 *
 * Mirrors the UML state diagram from the conception document.
 */
public enum ReservationStatus {
    PENDING,
    ACCEPTED,
    REJECTED,
    CANCELLED,
    COMPLETED,
    NO_SHOW,
    WAITING_PICKUP
}
