CREATE TABLE IF NOT EXISTS app_user (
    id UUID PRIMARY KEY,
    email VARCHAR(320) NOT NULL UNIQUE,
    password_hash VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE app_user
    ALTER COLUMN password_hash DROP NOT NULL;

CREATE TABLE IF NOT EXISTS family (
    id UUID PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_family (
    user_id UUID NOT NULL,
    family_id UUID NOT NULL,
    associated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_user_family_user UNIQUE (user_id),
    CONSTRAINT fk_user_family_user FOREIGN KEY (user_id) REFERENCES app_user(id),
    CONSTRAINT fk_user_family_family FOREIGN KEY (family_id) REFERENCES family(id)
);

CREATE TABLE IF NOT EXISTS family_member (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL,
    name VARCHAR(50) NOT NULL,
    responsible BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_family_member_family FOREIGN KEY (family_id) REFERENCES family(id)
);

ALTER TABLE family_member
    ADD COLUMN IF NOT EXISTS primary_responsible BOOLEAN NOT NULL DEFAULT FALSE
    CONSTRAINT ck_family_member_primary_responsible CHECK (NOT primary_responsible OR responsible);

CREATE UNIQUE INDEX IF NOT EXISTS uq_family_member_primary_responsible
    ON family_member(family_id) WHERE primary_responsible;

CREATE TABLE IF NOT EXISTS product (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL,
    name VARCHAR(50) NOT NULL,
    category VARCHAR(50) NOT NULL,
    unit VARCHAR(10) NOT NULL,
    CONSTRAINT fk_product_family FOREIGN KEY (family_id) REFERENCES family(id),
    CONSTRAINT ck_product_name_length CHECK (char_length(name) BETWEEN 2 AND 50),
    CONSTRAINT ck_product_category_length CHECK (char_length(category) BETWEEN 2 AND 50),
    CONSTRAINT ck_product_unit CHECK (unit IN ('unidade', 'grama', 'quilograma', 'mililitro', 'litro'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_product_family_id_id
    ON product(family_id, id);

-- Feature 019: categoria da lista padronizada (Grill Q1). Converte as categorias livres que já existem (Grill Q2):
-- o texto que bate com o código, o rótulo em inglês ou o equivalente em português recebe a categoria; o resto vira 'other'.
UPDATE product SET category = CASE
        WHEN translate(lower(btrim(category)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') IN ('produce', 'hortifruti') THEN 'produce'
        WHEN translate(lower(btrim(category)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') IN ('meat_seafood', 'meat & seafood', 'acougue e peixaria') THEN 'meat_seafood'
        WHEN translate(lower(btrim(category)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') IN ('dairy_eggs_deli', 'dairy, eggs & deli', 'laticinios, ovos e frios') THEN 'dairy_eggs_deli'
        WHEN translate(lower(btrim(category)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') IN ('bakery', 'padaria') THEN 'bakery'
        WHEN translate(lower(btrim(category)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') IN ('pantry_staples', 'pantry staples', 'mercearia') THEN 'pantry_staples'
        WHEN translate(lower(btrim(category)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') IN ('beverages', 'bebidas') THEN 'beverages'
        WHEN translate(lower(btrim(category)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') IN ('frozen', 'congelados') THEN 'frozen'
        WHEN translate(lower(btrim(category)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') IN ('snacks_sweets', 'snacks & sweets', 'salgadinhos, biscoitos e doces') THEN 'snacks_sweets'
        WHEN translate(lower(btrim(category)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') IN ('cleaning', 'limpeza') THEN 'cleaning'
        WHEN translate(lower(btrim(category)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') IN ('personal_care', 'personal care', 'higiene e beleza') THEN 'personal_care'
        WHEN translate(lower(btrim(category)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') IN ('baby', 'bebe') THEN 'baby'
        WHEN translate(lower(btrim(category)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') IN ('pet') THEN 'pet'
        WHEN translate(lower(btrim(category)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') IN ('other', 'outros') THEN 'other'
        ELSE 'other'
    END
WHERE category NOT IN ('produce', 'meat_seafood', 'dairy_eggs_deli', 'bakery', 'pantry_staples', 'beverages', 'frozen', 'snacks_sweets', 'cleaning', 'personal_care', 'baby', 'pet', 'other');

ALTER TABLE product DROP CONSTRAINT IF EXISTS ck_product_category;

ALTER TABLE product ADD CONSTRAINT ck_product_category CHECK (category IN ('produce', 'meat_seafood', 'dairy_eggs_deli', 'bakery', 'pantry_staples', 'beverages', 'frozen', 'snacks_sweets', 'cleaning', 'personal_care', 'baby', 'pet', 'other'));

CREATE TABLE IF NOT EXISTS pantry_entry (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL,
    product_id UUID NOT NULL,
    quantity NUMERIC(9,3) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_pantry_entry_quantity CHECK (quantity > 0 AND quantity <= 999999.999),
    CONSTRAINT fk_pantry_entry_family FOREIGN KEY (family_id) REFERENCES family(id),
    CONSTRAINT fk_pantry_entry_product_family FOREIGN KEY (family_id, product_id)
        REFERENCES product(family_id, id)
);

CREATE INDEX IF NOT EXISTS idx_pantry_entry_family_product_created_id
    ON pantry_entry(family_id, product_id, created_at, id);

CREATE TABLE IF NOT EXISTS store (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL,
    name VARCHAR(50) NOT NULL,
    CONSTRAINT fk_store_family FOREIGN KEY (family_id) REFERENCES family(id),
    CONSTRAINT ck_store_name_length CHECK (char_length(name) BETWEEN 2 AND 50)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_store_family_id_id
    ON store(family_id, id);

CREATE TABLE IF NOT EXISTS purchase (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL,
    purchase_date DATE NOT NULL,
    store_id UUID NOT NULL,
    CONSTRAINT ck_purchase_date CHECK (purchase_date BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'),
    CONSTRAINT fk_purchase_family FOREIGN KEY (family_id) REFERENCES family(id),
    CONSTRAINT fk_purchase_store_family FOREIGN KEY (family_id, store_id) REFERENCES store(family_id, id)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_purchase_family_id_id
    ON purchase(family_id, id);

CREATE TABLE IF NOT EXISTS purchase_item (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL,
    purchase_id UUID NOT NULL,
    product_id UUID NOT NULL,
    item_order INTEGER NOT NULL,
    unit VARCHAR(10) NOT NULL,
    quantity NUMERIC(9,3) NOT NULL,
    unit_price NUMERIC(8,2) NOT NULL,
    CONSTRAINT ck_purchase_item_unit CHECK (unit IN ('unidade', 'grama', 'quilograma', 'mililitro', 'litro')),
    CONSTRAINT ck_purchase_item_order CHECK (item_order >= 0),
    CONSTRAINT uq_purchase_item_order UNIQUE (purchase_id, item_order),
    CONSTRAINT ck_purchase_item_quantity CHECK (quantity > 0 AND quantity <= 999999.999),
    CONSTRAINT ck_purchase_item_unit_price CHECK (unit_price >= 0 AND unit_price <= 999999.99),
    CONSTRAINT fk_purchase_item_purchase_family FOREIGN KEY (family_id, purchase_id)
        REFERENCES purchase(family_id, id),
    CONSTRAINT fk_purchase_item_product_family FOREIGN KEY (family_id, product_id)
        REFERENCES product(family_id, id)
);

ALTER TABLE purchase
    ADD COLUMN IF NOT EXISTS access_key CHAR(44)
    CONSTRAINT ck_purchase_access_key CHECK (access_key ~ '^[0-9]{44}$');

CREATE INDEX IF NOT EXISTS idx_purchase_family_access_key
    ON purchase(family_id, access_key);

CREATE TABLE IF NOT EXISTS receipt_description_mapping (
    family_id UUID NOT NULL,
    normalized_description VARCHAR(120) NOT NULL,
    product_id UUID NOT NULL,
    CONSTRAINT pk_receipt_description_mapping PRIMARY KEY (family_id, normalized_description),
    CONSTRAINT ck_receipt_description_mapping_length CHECK (char_length(normalized_description) BETWEEN 1 AND 120),
    CONSTRAINT fk_receipt_description_mapping_product_family FOREIGN KEY (family_id, product_id)
        REFERENCES product(family_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS shopping_list_item (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL,
    product_id UUID NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'necessary',
    CONSTRAINT uq_shopping_list_item_family_product UNIQUE (family_id, product_id),
    CONSTRAINT ck_shopping_list_item_status CHECK (status IN ('necessary', 'completed')),
    CONSTRAINT fk_shopping_list_item_family FOREIGN KEY (family_id) REFERENCES family(id),
    CONSTRAINT fk_shopping_list_item_product_family FOREIGN KEY (family_id, product_id)
        REFERENCES product(family_id, id)
);

ALTER TABLE shopping_list_item ADD COLUMN IF NOT EXISTS fixed BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS federated_identity (
    provider VARCHAR(32) NOT NULL,
    provider_subject VARCHAR(255) NOT NULL,
    account_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_federated_identity UNIQUE (provider, provider_subject),
    CONSTRAINT fk_federated_identity_account FOREIGN KEY (account_id) REFERENCES app_user(id)
);

CREATE INDEX IF NOT EXISTS idx_federated_identity_account
    ON federated_identity(account_id);

CREATE TABLE IF NOT EXISTS family_invitation (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL,
    token_hash CHAR(64) NOT NULL,
    created_by UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(10) NOT NULL,
    accepted_by UUID,
    accepted_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT uq_family_invitation_token UNIQUE (token_hash),
    CONSTRAINT ck_family_invitation_status CHECK (status IN ('ACTIVE', 'ACCEPTED', 'REVOKED')),
    CONSTRAINT fk_family_invitation_family FOREIGN KEY (family_id) REFERENCES family(id),
    CONSTRAINT fk_family_invitation_created_by FOREIGN KEY (created_by) REFERENCES app_user(id),
    CONSTRAINT fk_family_invitation_accepted_by FOREIGN KEY (accepted_by) REFERENCES app_user(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_family_invitation_active
    ON family_invitation (family_id) WHERE status = 'ACTIVE';
