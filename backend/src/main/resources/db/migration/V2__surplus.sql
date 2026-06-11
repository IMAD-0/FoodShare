-- ============================================================================
-- V2 — Surplus food items
-- ============================================================================

CREATE TABLE surplus (
    id                      BIGSERIAL PRIMARY KEY,
    title                   VARCHAR(200)   NOT NULL,
    description             VARCHAR(2000),
    photo_url               VARCHAR(500),
    quantity                VARCHAR(80)    NOT NULL,
    conservation_duration   VARCHAR(80),
    expiration_datetime     TIMESTAMP      NOT NULL,
    pickup_address          VARCHAR(255)   NOT NULL,
    latitude                DOUBLE PRECISION NOT NULL,
    longitude               DOUBLE PRECISION NOT NULL,
    instructions            VARCHAR(1000),
    status                  VARCHAR(20)    NOT NULL DEFAULT 'DRAFT',
    donor_id                BIGINT         NOT NULL,
    category_id             BIGINT         NOT NULL,
    created_at              TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_surplus_donor
        FOREIGN KEY (donor_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_surplus_category
        FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE RESTRICT
);

-- Donor lists their surplus fast
CREATE INDEX idx_surplus_donor    ON surplus (donor_id);
-- Discover / search pages filter by status
CREATE INDEX idx_surplus_status   ON surplus (status);
-- Expiration sort for "expiring soon"
CREATE INDEX idx_surplus_expiry   ON surplus (expiration_datetime);
-- Category filter
CREATE INDEX idx_surplus_category ON surplus (category_id);
