-- Correção da Feature 028: guarda a falha definitiva do compartilhamento para não repetir a chamada a cada
-- abertura. NULL = compartilhado; senão o motivo ("scope" = falta a permissão de compartilhar, refazer a conexão).
ALTER TABLE family_calendar_share ADD COLUMN IF NOT EXISTS failure TEXT;
