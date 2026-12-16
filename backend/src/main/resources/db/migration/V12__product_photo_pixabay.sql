-- Feature 041: troca do Pexels pelo Pixabay (o Pexels parou de emitir chaves). Idempotente, como as demais.
-- O Pixabay proíbe hotlink permanente: a miniatura escolhida é baixada e guardada aqui, e photo_url passa a ser a
-- rota do próprio backend que a serve.
ALTER TABLE product_photo ADD COLUMN IF NOT EXISTS image BYTEA;
ALTER TABLE product_photo ADD COLUMN IF NOT EXISTS image_type VARCHAR(20);

-- Só na primeira aplicação (ainda existe pexels_url): renomeia a coluna e devolve para pendente as fotos e os
-- "sem foto" do Pexels, para serem buscados no Pixabay. A remoção pela pessoa (REMOVED) continua valendo.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema()
               AND table_name = 'product_photo' AND column_name = 'pexels_url') THEN
        ALTER TABLE product_photo RENAME COLUMN pexels_url TO source_url;
        UPDATE product_photo SET status = 'PENDING', photo_url = NULL, photographer = NULL, photographer_url = NULL,
            source_url = NULL, chosen_by_user = FALSE, claimed_until = NULL
        WHERE status IN ('FOUND', 'NOT_FOUND');
    END IF;
END $$;

-- Cache obrigatório de 24 h das buscas (termos do Pixabay), por termo buscado; vale para todas as famílias.
CREATE TABLE IF NOT EXISTS photo_search_cache (
    query VARCHAR(100) NOT NULL,
    photos TEXT NOT NULL,
    fetched_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT pk_photo_search_cache PRIMARY KEY (query)
);
