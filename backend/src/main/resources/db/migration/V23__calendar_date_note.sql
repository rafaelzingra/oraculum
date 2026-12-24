-- Feature 066: anotação da família em feriado e aniversário (só daquela data, daquele ano).
CREATE TABLE IF NOT EXISTS calendar_date_note (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL REFERENCES family(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    member_id UUID NULL REFERENCES family_member(id) ON DELETE CASCADE,
    holiday_key VARCHAR(80) NULL,
    note VARCHAR(500) NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT calendar_date_note_one_ref CHECK ((member_id IS NULL) <> (holiday_key IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS calendar_date_note_member_uq
    ON calendar_date_note (family_id, date, member_id) WHERE member_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS calendar_date_note_holiday_uq
    ON calendar_date_note (family_id, date, holiday_key) WHERE holiday_key IS NOT NULL;
