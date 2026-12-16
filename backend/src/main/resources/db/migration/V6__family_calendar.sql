-- Feature 028: vínculo da família com um calendário do Google e compartilhamentos já feitos.
CREATE TABLE IF NOT EXISTS family_calendar (
    family_id UUID NOT NULL,
    google_calendar_id TEXT NOT NULL,
    connected_by UUID NOT NULL,
    refresh_token_enc TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT pk_family_calendar PRIMARY KEY (family_id),
    CONSTRAINT fk_family_calendar_family FOREIGN KEY (family_id) REFERENCES family(id),
    CONSTRAINT fk_family_calendar_connected_by FOREIGN KEY (connected_by) REFERENCES app_user(id)
);
CREATE TABLE IF NOT EXISTS family_calendar_share (
    family_id UUID NOT NULL,
    email TEXT NOT NULL,
    shared_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT pk_family_calendar_share PRIMARY KEY (family_id, email),
    CONSTRAINT fk_family_calendar_share_calendar FOREIGN KEY (family_id)
        REFERENCES family_calendar(family_id) ON DELETE CASCADE
);
