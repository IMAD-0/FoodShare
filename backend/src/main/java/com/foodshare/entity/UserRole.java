package com.foodshare.entity;

/**
 * Roles supported by the application.
 * Kept as an enum (PostgreSQL VARCHAR) to make it easy to add ADMIN checks.
 */
public enum UserRole {
    USER,
    ADMIN
}
