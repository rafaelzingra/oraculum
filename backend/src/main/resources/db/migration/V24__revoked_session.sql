CREATE TABLE IF NOT EXISTS revoked_session (
    jti UUID PRIMARY KEY,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_revoked_session_expires_at ON revoked_session (expires_at);
