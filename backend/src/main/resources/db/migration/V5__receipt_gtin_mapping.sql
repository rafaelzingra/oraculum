-- Feature 036: associação por GTIN entre o código do item do cupom e o produto da família.
CREATE TABLE IF NOT EXISTS receipt_gtin_mapping (
    family_id UUID NOT NULL,
    gtin CHAR(14) NOT NULL,
    product_id UUID NOT NULL,
    CONSTRAINT pk_receipt_gtin_mapping PRIMARY KEY (family_id, gtin),
    CONSTRAINT ck_receipt_gtin_mapping_gtin CHECK (gtin ~ '^[0-9]{14}$'),
    CONSTRAINT fk_receipt_gtin_mapping_product_family FOREIGN KEY (family_id, product_id)
        REFERENCES product(family_id, id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_receipt_gtin_mapping_product ON receipt_gtin_mapping(family_id, product_id);
