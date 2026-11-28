CREATE TABLE IF NOT EXISTS companies (
  id uuid PRIMARY KEY,
  name varchar(150) NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL DEFAULT now()
);
INSERT INTO companies (id, name) VALUES ('00000000-0000-0000-0000-000000000001', 'Default') ON CONFLICT (id) DO NOTHING;

ALTER TABLE users ADD COLUMN IF NOT EXISTS company_id uuid;
UPDATE users SET company_id = '00000000-0000-0000-0000-000000000001' WHERE company_id IS NULL;
ALTER TABLE users ALTER COLUMN company_id SET NOT NULL;

ALTER TABLE devices ADD COLUMN IF NOT EXISTS company_id uuid;
UPDATE devices SET company_id = '00000000-0000-0000-0000-000000000001' WHERE company_id IS NULL;
ALTER TABLE devices ALTER COLUMN company_id SET NOT NULL;

ALTER TABLE representatives ADD COLUMN IF NOT EXISTS company_id uuid;
UPDATE representatives SET company_id = '00000000-0000-0000-0000-000000000001' WHERE company_id IS NULL;
ALTER TABLE representatives ALTER COLUMN company_id SET NOT NULL;

ALTER TABLE drivers ADD COLUMN IF NOT EXISTS company_id uuid;
UPDATE drivers SET company_id = '00000000-0000-0000-0000-000000000001' WHERE company_id IS NULL;
ALTER TABLE drivers ALTER COLUMN company_id SET NOT NULL;

ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS company_id uuid;
UPDATE vehicles SET company_id = '00000000-0000-0000-0000-000000000001' WHERE company_id IS NULL;
ALTER TABLE vehicles ALTER COLUMN company_id SET NOT NULL;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS company_id uuid;
UPDATE orders SET company_id = '00000000-0000-0000-0000-000000000001' WHERE company_id IS NULL;
ALTER TABLE orders ALTER COLUMN company_id SET NOT NULL;

ALTER TABLE trips ADD COLUMN IF NOT EXISTS company_id uuid;
UPDATE trips SET company_id = '00000000-0000-0000-0000-000000000001' WHERE company_id IS NULL;
ALTER TABLE trips ALTER COLUMN company_id SET NOT NULL;

ALTER TABLE delivery_events ADD COLUMN IF NOT EXISTS company_id uuid;
UPDATE delivery_events SET company_id = '00000000-0000-0000-0000-000000000001' WHERE company_id IS NULL;
ALTER TABLE delivery_events ALTER COLUMN company_id SET NOT NULL;

ALTER TABLE documents ADD COLUMN IF NOT EXISTS company_id uuid;
UPDATE documents SET company_id = '00000000-0000-0000-0000-000000000001' WHERE company_id IS NULL;
ALTER TABLE documents ALTER COLUMN company_id SET NOT NULL;

ALTER TABLE messages ADD COLUMN IF NOT EXISTS company_id uuid;
UPDATE messages SET company_id = '00000000-0000-0000-0000-000000000001' WHERE company_id IS NULL;
ALTER TABLE messages ALTER COLUMN company_id SET NOT NULL;

ALTER TABLE import_jobs ADD COLUMN IF NOT EXISTS company_id uuid;
UPDATE import_jobs SET company_id = '00000000-0000-0000-0000-000000000001' WHERE company_id IS NULL;
ALTER TABLE import_jobs ALTER COLUMN company_id SET NOT NULL;

ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS company_id uuid;
UPDATE audit_logs SET company_id = '00000000-0000-0000-0000-000000000001' WHERE company_id IS NULL;

ALTER TABLE sync_operations ADD COLUMN IF NOT EXISTS company_id uuid;
UPDATE sync_operations SET company_id = '00000000-0000-0000-0000-000000000001' WHERE company_id IS NULL;
ALTER TABLE sync_operations ALTER COLUMN company_id SET NOT NULL;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['users','devices','representatives','drivers','vehicles','orders','trips','delivery_events','documents','messages','import_jobs','sync_operations'] LOOP
    EXECUTE format('ALTER TABLE %I DROP CONSTRAINT IF EXISTS %I', t, t || '_company_id_fkey');
    EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I FOREIGN KEY (company_id) REFERENCES companies(id)', t, t || '_company_id_fkey');
  END LOOP;
END $$;