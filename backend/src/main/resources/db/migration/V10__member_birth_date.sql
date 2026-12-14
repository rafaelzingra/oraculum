-- Feature 029: data de nascimento opcional do membro da família.
ALTER TABLE family_member ADD COLUMN IF NOT EXISTS birth_date DATE;
