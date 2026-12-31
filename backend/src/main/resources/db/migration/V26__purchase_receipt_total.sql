ALTER TABLE purchase ADD COLUMN IF NOT EXISTS receipt_total NUMERIC(10,2)
    CHECK (receipt_total IS NULL OR (receipt_total >= 0 AND receipt_total <= 99999999.99));
