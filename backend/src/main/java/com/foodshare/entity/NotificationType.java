package com.foodshare.entity;

/**
 * Types of in-app + real-time notifications.
 */
public enum NotificationType {
    NEW_RESERVATION,         // sent to donor when someone reserves
    RESERVATION_ACCEPTED,    // sent to beneficiary when donor accepts
    RESERVATION_REJECTED,    // sent to beneficiary when donor rejects
    RESERVATION_CANCELLED,   // sent to donor when beneficiary cancels
    PICKUP_CONFIRMED,        // sent to donor when beneficiary confirms pickup
    PICKUP_COMPLETED,        // sent to beneficiary when donor marks complete
    NEW_RATING,              // sent to user when they receive a rating
    EXPIRATION_WARNING,      // sent to donor ~3h before surplus expires
    SURPLUS_EXPIRED,         // sent to donor when surplus is auto-expired
    SYSTEM                   // generic / admin
}
