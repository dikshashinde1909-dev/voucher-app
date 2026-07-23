DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM ('employee', 'director', 'accounts');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'voucher_status') THEN
        CREATE TYPE voucher_status AS ENUM ('draft', 'pending', 'approved', 'rejected');
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS users (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(150) NOT NULL,
    email           VARCHAR(150) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    role            user_role NOT NULL,
    department      VARCHAR(100),
    employee_code   VARCHAR(50),
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Sequence backing human-readable, auto-generated voucher numbers (e.g. VCH-2026-00001)
CREATE SEQUENCE IF NOT EXISTS voucher_number_seq START 1;

CREATE TABLE IF NOT EXISTS vouchers (
    id                    SERIAL PRIMARY KEY,
    voucher_number        VARCHAR(30) UNIQUE NOT NULL,
    voucher_date          DATE NOT NULL DEFAULT CURRENT_DATE,
    expense_date          DATE NOT NULL,
    department            VARCHAR(100) NOT NULL,
    expense_title         VARCHAR(200) NOT NULL,
    expense_category      VARCHAR(100) NOT NULL,
    expense_description   TEXT,
    amount                NUMERIC(12,2) NOT NULL CHECK (amount > 0),

    employee_id           INTEGER NOT NULL REFERENCES users(id),
    employee_signature_url VARCHAR(255),

    status                voucher_status NOT NULL DEFAULT 'draft',
    director_signature_url VARCHAR(255),
    approval_date          TIMESTAMP,
    rejection_reason       TEXT,
    reviewed_by             INTEGER REFERENCES users(id),

    created_at            TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at             TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vouchers_employee ON vouchers(employee_id);
CREATE INDEX IF NOT EXISTS idx_vouchers_status ON vouchers(status);
CREATE INDEX IF NOT EXISTS idx_vouchers_department ON vouchers(department);
CREATE INDEX IF NOT EXISTS idx_vouchers_category ON vouchers(expense_category);

-- Keep updated_at current on every row change
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_vouchers_updated_at ON vouchers;
CREATE TRIGGER trg_vouchers_updated_at
BEFORE UPDATE ON vouchers
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
