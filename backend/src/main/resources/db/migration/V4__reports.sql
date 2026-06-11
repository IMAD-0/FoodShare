-- ============================================================================
-- V4 — Reports & Moderation
-- Implements UC-19 (file a report) and UC-27 (review reports).
-- ============================================================================

CREATE TABLE reports (
    id              BIGSERIAL PRIMARY KEY,
    reporter_id     BIGINT         NOT NULL,
    surplus_id      BIGINT,
    reason          VARCHAR(80)    NOT NULL,
    description     VARCHAR(1000),
    status          VARCHAR(20)    NOT NULL DEFAULT 'OPEN',
    resolved_by     BIGINT,
    resolved_at     TIMESTAMP,
    created_at      TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_rep_reporter
        FOREIGN KEY (reporter_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_rep_surplus
        FOREIGN KEY (surplus_id)  REFERENCES surplus (id) ON DELETE SET NULL,
    CONSTRAINT fk_rep_resolver
        FOREIGN KEY (resolved_by) REFERENCES users (id) ON DELETE SET NULL
);

CREATE INDEX idx_reports_status    ON reports (status);
CREATE INDEX idx_reports_reporter  ON reports (reporter_id);
CREATE INDEX idx_reports_surplus   ON reports (surplus_id);
