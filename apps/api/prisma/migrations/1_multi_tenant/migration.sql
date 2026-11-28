-- Multi-tenant foundation: companies table + company_id on every tenant-owned entity.
CREATE TABLE IF NOT EXISTS companies (
  id uuid PRIMARY KEY,
  name varchar(150) NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL
);
INSERT INTO companies (id, name, updated_at) VALUES ('00000000-0000-0000-0000-000000000001', 'Default', now()) ON CONFLICT (id) DO NOTHING;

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
    EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE RESTRICT ON UPDATE CASCADE', t, t || '_company_id_fkey');
  END LOOP;
  EXECUTE 'ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_company_id_fkey';
  EXECUTE 'ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL ON UPDATE CASCADE';
END $$;

-- Per-company uniqueness: replace global unique indexes with composite (company_id, ...) constraints.
DROP INDEX IF EXISTS devices_device_identifier_key;
DROP INDEX IF EXISTS representatives_employee_code_key;
DROP INDEX IF EXISTS drivers_phone_key;
DROP INDEX IF EXISTS drivers_employee_code_key;
DROP INDEX IF EXISTS vehicles_plate_normalized_key;
DROP INDEX IF EXISTS orders_order_number_key;
DROP INDEX IF EXISTS trips_trip_number_key;
DROP INDEX IF EXISTS delivery_events_idempotency_key_key;
DROP INDEX IF EXISTS documents_storage_key_key;
DROP INDEX IF EXISTS messages_idempotency_key_key;
DROP INDEX IF EXISTS sync_operations_operation_id_key;

ALTER TABLE devices DROP CONSTRAINT IF EXISTS devices_device_identifier_key;
ALTER TABLE devices ADD CONSTRAINT devices_company_id_device_identifier_key UNIQUE (company_id, device_identifier);

ALTER TABLE representatives DROP CONSTRAINT IF EXISTS representatives_employee_code_key;
ALTER TABLE representatives ADD CONSTRAINT representatives_company_id_employee_code_key UNIQUE (company_id, employee_code);

ALTER TABLE drivers DROP CONSTRAINT IF EXISTS drivers_phone_key;
ALTER TABLE drivers ADD CONSTRAINT drivers_company_id_phone_key UNIQUE (company_id, phone);
ALTER TABLE drivers DROP CONSTRAINT IF EXISTS drivers_employee_code_key;
ALTER TABLE drivers ADD CONSTRAINT drivers_company_id_employee_code_key UNIQUE (company_id, employee_code);

ALTER TABLE vehicles DROP CONSTRAINT IF EXISTS vehicles_plate_normalized_key;
ALTER TABLE vehicles ADD CONSTRAINT vehicles_company_id_plate_normalized_key UNIQUE (company_id, plate_normalized);

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_order_number_key;
ALTER TABLE orders ADD CONSTRAINT orders_company_id_order_number_key UNIQUE (company_id, order_number);

ALTER TABLE trips DROP CONSTRAINT IF EXISTS trips_trip_number_key;
ALTER TABLE trips ADD CONSTRAINT trips_company_id_trip_number_key UNIQUE (company_id, trip_number);

ALTER TABLE delivery_events DROP CONSTRAINT IF EXISTS delivery_events_idempotency_key_key;
ALTER TABLE delivery_events ADD CONSTRAINT delivery_events_company_id_idempotency_key_key UNIQUE (company_id, idempotency_key);

ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_storage_key_key;
ALTER TABLE documents ADD CONSTRAINT documents_company_id_storage_key_key UNIQUE (company_id, storage_key);

ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_idempotency_key_key;
ALTER TABLE messages ADD CONSTRAINT messages_company_id_idempotency_key_key UNIQUE (company_id, idempotency_key);

ALTER TABLE sync_operations DROP CONSTRAINT IF EXISTS sync_operations_operation_id_key;
ALTER TABLE sync_operations ADD CONSTRAINT sync_operations_company_id_operation_id_key UNIQUE (company_id, operation_id);