package com.foodshare.entity;

/**
 * Lifecycle of a user-filed report.
 *   OPEN     → just filed, awaiting admin review
 *   REVIEWED → an admin has looked at it
 *   RESOLVED → action taken (user banned, surplus removed, dismissed, …)
 */
public enum ReportStatus {
    OPEN,
    REVIEWED,
    RESOLVED
}
