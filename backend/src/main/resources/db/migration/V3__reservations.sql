-- ============================================================================
-- V3 — Reservations
-- A reservation is the bridge between a beneficiary and a surplus item.
--
-- UML constraints honoured:
--   * A surplus can have AT MOST ONE active reservation
--     (we enforce this in the service layer; the column is uniq per
--      (surplus_id, status) only for the "active" statuses using a
--      partial unique index so cancelled / completed don't block re-use).
--   * A user cannot reserve their own surplus (checked in the service).
-- ============================================================================

CREATE TABLE reservations (
    id                      BIGSERIAL PRIMARY KEY,
    surplus_id              BIGINT         NOT NULL,
    beneficiary_id          BIGINT         NOT NULL,
    donor_id                BIGINT         NOT NULL,
    status                  VARCHAR(20)    NOT NULL DEFAULT 'PENDING',
    message                 VARCHAR(500),
    pickup_scheduled_at     TIMESTAMP,
    pickup_confirmed_at     TIMESTAMP,
    completed_at            TIMESTAMP,
    created_at              TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_res_surplus
        FOREIGN KEY (surplus_id)     REFERENCES surplus (id) ON DELETE CASCADE,
    CONSTRAINT fk_res_beneficiary
        FOREIGN KEY (beneficiary_id) REFERENCES users (id)    ON DELETE CASCADE,
    CONSTRAINT fk_res_donor
        FOREIGN KEY (donor_id)       REFERENCES users (id)    ON DELETE CASCADE
);

-- Speed up the most common lookups
CREATE INDEX idx_res_beneficiary  ON reservations (beneficiary_id);
CREATE INDEX idx_res_donor        ON reservations (donor_id);
CREATE INDEX idx_res_status       ON reservations (status);
CREATE INDEX idx_res_surplus      ON reservations (surplus_id);

-- A surplus can have at most one "active" reservation at a time
-- (PENDING, ACCEPTED, WAITING_PICKUP). CANCELLED / REJECTED / COMPLETED /
-- NO_SHOW don't count, so the surplus can be reserved again afterwards.
CREATE UNIQUE INDEX uq_res_surplus_active
    ON reservations (surplus_id)
    WHERE status IN ('PENDING', 'ACCEPTED', 'WAITING_PICKUP');
