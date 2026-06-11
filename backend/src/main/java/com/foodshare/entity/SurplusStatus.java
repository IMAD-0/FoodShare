package com.foodshare.entity;

/**
 * Lifecycle of a surplus item.
 *
 *   DRAFT          → being edited, hidden from other users
 *   AVAILABLE      → published, can be reserved
 *   RESERVED       → an active reservation exists
 *   WAITING_PICKUP → beneficiary confirmed pickup
 *   PICKED_UP      → transaction complete
 *   EXPIRED        → past expirationDateTime
 *   CANCELLED      → donor or admin cancelled
 */
public enum SurplusStatus {
    DRAFT,
    AVAILABLE,
    RESERVED,
    WAITING_PICKUP,
    PICKED_UP,
    EXPIRED,
    CANCELLED
}
