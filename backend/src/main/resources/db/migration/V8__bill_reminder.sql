-- Feature 030: contas a pagar recorrentes (dia do mês) por família.
CREATE TABLE IF NOT EXISTS bill_reminder (
    id UUID NOT NULL,
    family_id UUID NOT NULL,
    name VARCHAR(100) NOT NULL,
    due_day SMALLINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT pk_bill_reminder PRIMARY KEY (id),
    CONSTRAINT fk_bill_reminder_family FOREIGN KEY (family_id) REFERENCES family(id) ON DELETE CASCADE,
    CONSTRAINT ck_bill_reminder_due_day CHECK (due_day BETWEEN 1 AND 31)
);
CREATE INDEX IF NOT EXISTS idx_bill_reminder_family ON bill_reminder (family_id);
