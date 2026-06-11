-- ============================================================================
-- FoodShare — V1 initial schema
-- Tables for Increment 1: users + categories (needed by the user class).
-- Future migrations (V2__, V3__, ...) will add surplus, reservations, etc.
-- ============================================================================

-- ---------- USERS ----------
CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(120)   NOT NULL,
    email           VARCHAR(180)   NOT NULL UNIQUE,
    password_hash   VARCHAR(255)   NOT NULL,
    phone           VARCHAR(40),
    avatar_url      VARCHAR(500),
    address         VARCHAR(255),
    latitude        DOUBLE PRECISION,
    longitude       DOUBLE PRECISION,
    trust_score     DECIMAL(3,2)   NOT NULL DEFAULT 5.00,
    is_active       BOOLEAN        NOT NULL DEFAULT TRUE,
    role            VARCHAR(20)    NOT NULL DEFAULT 'USER',
    created_at      TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users (email);
CREATE INDEX idx_users_role  ON users (role);

-- ---------- CATEGORIES (seed data only — no CRUD endpoints in Inc 1) ----------
CREATE TABLE categories (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(80)  NOT NULL UNIQUE,
    icon        VARCHAR(80),
    description VARCHAR(255)
);

INSERT INTO categories (name, icon, description) VALUES
    ('Bakery',       'wheat',     'Bread, pastries, baked goods'),
    ('Produce',      'apple',     'Fresh fruits and vegetables'),
    ('Prepared',     'utensils',  'Cooked meals, ready to eat'),
    ('Dairy',        'milk',      'Milk, cheese, yogurt'),
    ('Pantry',       'jar',       'Canned, dried, non-perishable'),
    ('Beverages',    'cup',       'Water, juice, soft drinks');
