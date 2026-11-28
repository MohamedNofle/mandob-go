-- ============================================================================
-- Mandob GO — Additional PostgreSQL Constraints & Partial Indexes
-- Applied alongside Prisma migrations to enforce business rules at DB level.
-- ============================================================================

-- BR-003: An order cannot be assigned to more than one active trip at a time.
CREATE UNIQUE INDEX IF NOT EXISTS uq_trip_orders_active_order
  ON trip_orders (order_id)
  WHERE is_active = true;

-- Prevent modification or deletion of audit_logs at the database trigger level
-- (Application-level append-only reinforcement).
CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only; UPDATE and DELETE are prohibited';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_log_mutation();
