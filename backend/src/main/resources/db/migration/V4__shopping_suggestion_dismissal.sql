-- Feature 027: dispensa de sugestões de compra (uma por produto, com a data em que foi feita).
CREATE TABLE IF NOT EXISTS shopping_suggestion_dismissal (
    family_id UUID NOT NULL, product_id UUID NOT NULL, dismissed_on DATE NOT NULL,
    CONSTRAINT pk_shopping_suggestion_dismissal PRIMARY KEY (family_id, product_id),
    CONSTRAINT fk_shopping_suggestion_dismissal_product FOREIGN KEY (family_id, product_id)
        REFERENCES product(family_id, id) ON DELETE CASCADE
);
