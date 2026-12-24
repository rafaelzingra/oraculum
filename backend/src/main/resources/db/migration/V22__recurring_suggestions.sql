-- Feature 064: sugestões de produtos recorrentes ("compra sempre").
ALTER TABLE shopping_suggestion_dismissal ADD COLUMN IF NOT EXISTS dismissed_at TIMESTAMPTZ;
CREATE TABLE IF NOT EXISTS shopping_list_cycle (
    family_id UUID NOT NULL PRIMARY KEY REFERENCES family(id) ON DELETE CASCADE,
    finished_at TIMESTAMPTZ NOT NULL
);
