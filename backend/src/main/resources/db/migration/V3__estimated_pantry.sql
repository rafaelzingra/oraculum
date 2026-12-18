-- Feature 026: a despensa estimada substitui a despensa manual da 015 (Grill Q5).
-- As entradas manuais antigas são descartadas, sem migração.
DROP TABLE IF EXISTS pantry_entry;

CREATE TABLE IF NOT EXISTS pantry_adjustment (
    family_id UUID NOT NULL,
    product_id UUID NOT NULL,
    action VARCHAR(16) NOT NULL,
    adjusted_on DATE NOT NULL,
    CONSTRAINT pk_pantry_adjustment PRIMARY KEY (family_id, product_id),
    CONSTRAINT ck_pantry_adjustment_action CHECK (action IN ('ran_out', 'still_have')),
    CONSTRAINT fk_pantry_adjustment_product FOREIGN KEY (family_id, product_id)
        REFERENCES product(family_id, id) ON DELETE CASCADE
);
