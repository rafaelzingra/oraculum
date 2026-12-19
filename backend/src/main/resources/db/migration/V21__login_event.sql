-- Feature 052: registro de cada login com sucesso, só para o painel de administração (sem e-mail aqui).
CREATE TABLE IF NOT EXISTS login_event (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_login_event_created_at ON login_event (created_at);
