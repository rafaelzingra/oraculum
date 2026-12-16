-- Feature 047: autor e data do item da lista e leituras de avisos por pessoa.
ALTER TABLE shopping_list_item
    ADD COLUMN IF NOT EXISTS added_by UUID NULL REFERENCES app_user(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS added_at TIMESTAMPTZ NULL;

CREATE TABLE IF NOT EXISTS notification_read (
    user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    key VARCHAR(200) NOT NULL,
    read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, key)
);
