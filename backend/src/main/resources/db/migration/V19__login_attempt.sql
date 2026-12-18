-- Feature 024: limite de tentativas de login por e-mail (5 falhas em 15 minutos).
CREATE TABLE IF NOT EXISTS login_attempt (
    email TEXT PRIMARY KEY,
    failures INT NOT NULL,
    window_start TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_login_attempt_window_start ON login_attempt (window_start);
