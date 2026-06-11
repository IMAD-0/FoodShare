-- ============================================================================
-- V5 — Notifications & Trust Score helpers
-- ============================================================================

-- ---------- NOTIFICATIONS ----------
CREATE TABLE notifications (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT         NOT NULL,
    type            VARCHAR(40)    NOT NULL,
    title           VARCHAR(200)   NOT NULL,
    message         VARCHAR(1000),
    link            VARCHAR(500),
    is_read         BOOLEAN        NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_notif_user
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_notif_user_unread
    ON notifications (user_id, is_read, created_at DESC);
