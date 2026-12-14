-- Feature 025: item fixo da lista de compras.
ALTER TABLE shopping_list_item ADD COLUMN IF NOT EXISTS fixed BOOLEAN NOT NULL DEFAULT FALSE;
