-- Feature 044: idioma da interface por pessoa. Contas existentes ficam em português.
ALTER TABLE app_user
    ADD COLUMN IF NOT EXISTS language VARCHAR(2) NOT NULL DEFAULT 'pt';

ALTER TABLE app_user
    DROP CONSTRAINT IF EXISTS app_user_language_check;

ALTER TABLE app_user
    ADD CONSTRAINT app_user_language_check CHECK (language IN ('pt', 'en'));
