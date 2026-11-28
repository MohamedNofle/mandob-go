# Mandob GO — Database Engineering Specification (`DATABASE.md`)

**Version:** 1.0  
**Engine:** PostgreSQL 16 (UTC Timezone)  
**ORM:** Prisma (`apps/api/prisma/schema.prisma`)  
**ID Strategy:** UUID v4 (`@db.Uuid`)  
**Timestamps:** `TIMESTAMPTZ(3)` in UTC (`TZ=UTC`, `PGTZ=UTC`)

---

## 1. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    ROLES ||--o{ USERS : assigns
    ROLES ||--o{ ROLE_PERMISSIONS : has
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : granted_to

    USERS ||--o| REPRESENTATIVES : profile
    USERS ||--o{ DEVICES : owns
    USERS ||--o{ ACTIVATION_CODES : receives
    USERS ||--o{ SESSIONS : authenticates
    DEVICES ||--o{ SESSIONS : binds

    REPRESENTATIVES ||--o{ TRIPS : assigned_to
    DRIVERS ||--o{ TRIPS : drives
    VEHICLES ||--o{ TRIPS : used_in
    USERS ||--o{ TRIPS : created_by

    TRIPS ||--o{ TRIP_ORDERS : contains
    ORDERS ||--o{ TRIP_ORDERS : scheduled_in
    IMPORT_JOBS ||--o{ ORDERS : imports

    ORDERS ||--o{ ORDER_EVENTS : status_history
    ORDERS ||--o{ DELIVERY_EVENTS : delivery_log
    ORDERS ||--o{ DOCUMENTS : attaches
    ORDERS ||--o{ MESSAGES : thread

    MESSAGES ||--o{ MESSAGE_ATTACHMENTS : links
    DOCUMENTS ||--o{ MESSAGE_ATTACHMENTS : attached_to

    USERS ||--o{ AUDIT_LOGS : generates
    DEVICES ||--o{ SYNC_OPERATIONS : submits
```

---

## 2. Modules & Tables Summary

| Module                    | Tables                                                                                         | Purpose                                                                                                  |
| ------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **02.2 Identity & RBAC**  | `roles`, `permissions`, `role_permissions`, `users`, `devices`, `activation_codes`, `sessions` | Role-based access, Argon2id credentials, one-time device activation, refresh token rotation & revocation |
| **02.3 Workforce**        | `representatives`, `drivers`                                                                   | Field reps linked to user accounts and drivers managed by supervisors                                    |
| **02.4 Fleet**            | `vehicles`                                                                                     | Company vehicles with normalized unique plates and operational status                                    |
| **02.5 Orders**           | `orders`, `order_events`                                                                       | Core order records with optimistic locking (`version`), archive flags, and immutable status transitions  |
| **02.6 Trips**            | `trips`, `trip_orders`                                                                         | Trip lifecycle (`DRAFT -> PLANNED -> ACTIVE -> REVIEW -> CLOSED / CANCELLED`) and ordered stop sequence  |
| **02.7 Delivery**         | `delivery_events`                                                                              | Offline-first append-only delivery events storing both `device_event_at` and `server_received_at`        |
| **02.8 Docs & Messaging** | `documents`, `messages`, `message_attachments`                                                 | Checksummed file metadata (soft-delete) and per-order supervisor/rep chat with idempotency               |
| **02.9 System**           | `audit_logs`, `sync_operations`, `import_jobs`, `system_settings`, `backup_records`            | Append-only audit trail, offline outbox sync tracking, Excel import jobs, config, and backups            |

---

## 3. Data Integrity & Business Rules Enforced

1. **BR-003 (Single Active Trip per Order):**  
   Enforced via PostgreSQL partial unique index in `apps/api/prisma/constraints.sql`:
   ```sql
   CREATE UNIQUE INDEX uq_trip_orders_active_order
     ON trip_orders (order_id)
     WHERE is_active = true;
   ```
2. **Append-Only Audit Logs:**  
   `audit_logs` is protected at the DB level by trigger `trg_audit_logs_immutable` (`BEFORE UPDATE OR DELETE`) so historical audit records cannot be mutated or deleted through SQL.
3. **Offline Idempotency:**  
   `delivery_events.idempotency_key`, `messages.idempotency_key`, and `sync_operations.operation_id` are `UUID @unique` to guarantee at-most-once processing on retries.
4. **Optimistic Concurrency:**  
   `orders.version` (`BigInt`) detects conflicting edits between supervisor updates and offline mobile syncs.
5. **Dual Timestamps:**  
   `delivery_events` records `device_event_at` and `server_received_at` separately alongside `device_sequence` and `is_clock_skewed`.
