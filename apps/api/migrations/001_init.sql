-- rozszerzenia UUID
CREATE EXTENSION IF NOT EXISTS pgcrypto;


-- admins
CREATE TABLE IF NOT EXISTS admins (
id SERIAL PRIMARY KEY,
email TEXT UNIQUE NOT NULL,
pass_hash TEXT NOT NULL,
role TEXT NOT NULL DEFAULT 'admin',
created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- employees
CREATE TABLE IF NOT EXISTS employees (
id SERIAL PRIMARY KEY,
full_name TEXT NOT NULL,
pin_hash TEXT NULL,
team TEXT NULL,
active BOOLEAN NOT NULL DEFAULT true,
created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS employees_active_idx ON employees(active);


-- kiosks
CREATE TABLE IF NOT EXISTS kiosks (
id SERIAL PRIMARY KEY,
name TEXT,
paired_at TIMESTAMPTZ,
last_heartbeat_at TIMESTAMPTZ,
app_version TEXT,
created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- events
CREATE TABLE IF NOT EXISTS events (
id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
employee_id INT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
type TEXT NOT NULL CHECK (type IN ('in','out')),
ts TIMESTAMPTZ NOT NULL DEFAULT now(),
kiosk_id INT NULL REFERENCES kiosks(id) ON DELETE SET NULL,
method TEXT NULL,
idempotency_key TEXT UNIQUE NULL,
reconciled BOOLEAN NOT NULL DEFAULT false,
meta JSONB NULL
);
CREATE INDEX IF NOT EXISTS events_emp_ts_idx ON events(employee_id, ts DESC);


-- audit_logs
CREATE TABLE IF NOT EXISTS audit_logs (
id BIGSERIAL PRIMARY KEY,
actor_admin_id INT REFERENCES admins(id) ON DELETE SET NULL,
action TEXT NOT NULL,
target_type TEXT NOT NULL,
target_id TEXT NOT NULL,
ts TIMESTAMPTZ NOT NULL DEFAULT now(),
diff JSONB
);