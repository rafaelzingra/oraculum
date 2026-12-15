-- Feature 041: foto de produto (Pexels) por produto e registro das buscas feitas ao Pexels.
CREATE TABLE IF NOT EXISTS product_photo (
    product_id UUID NOT NULL,
    family_id UUID NOT NULL,
    status VARCHAR(10) NOT NULL,
    photo_url VARCHAR(500),
    photographer VARCHAR(200),
    photographer_url VARCHAR(500),
    pexels_url VARCHAR(500),
    chosen_by_user BOOLEAN NOT NULL DEFAULT FALSE,
    claimed_until TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT pk_product_photo PRIMARY KEY (product_id),
    CONSTRAINT ck_product_photo_status CHECK (status IN ('PENDING', 'FOUND', 'NOT_FOUND', 'REMOVED')),
    CONSTRAINT fk_product_photo_product_family FOREIGN KEY (family_id, product_id)
        REFERENCES product(family_id, id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_product_photo_family_status ON product_photo (family_id, status, created_at);

-- Sem FK: o registro de tentativas sobrevive ao produto (a cota por hora vale para a chave inteira).
CREATE TABLE IF NOT EXISTS photo_search_attempt (
    id UUID NOT NULL,
    product_id UUID NOT NULL,
    attempted_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT pk_photo_search_attempt PRIMARY KEY (id)
);
CREATE INDEX IF NOT EXISTS idx_photo_search_attempt_at ON photo_search_attempt (attempted_at);

INSERT INTO product_photo (product_id, family_id, status)
SELECT id, family_id, 'PENDING' FROM product
ON CONFLICT (product_id) DO NOTHING;
