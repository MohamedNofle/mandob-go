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