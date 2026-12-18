CREATE TABLE IF NOT EXISTS pantry_removal (
    family_id UUID NOT NULL, product_id UUID NOT NULL, removed_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT pk_pantry_removal PRIMARY KEY (family_id, product_id),
    CONSTRAINT fk_pantry_removal_product FOREIGN KEY (family_id, product_id)
        REFERENCES product(family_id, id) ON DELETE CASCADE
);

ALTER TABLE purchase ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP;
