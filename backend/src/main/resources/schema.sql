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

CREATE TABLE IF NOT EXISTS store (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL,
    name VARCHAR(50) NOT NULL,
    CONSTRAINT fk_store_family FOREIGN KEY (family_id) REFERENCES family(id),
    CONSTRAINT ck_store_name_length CHECK (char_length(name) BETWEEN 2 AND 50)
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
