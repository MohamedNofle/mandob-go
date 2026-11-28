# Mandob GO — REST API v1

**Base URL:** `/api/v1`
**Auth:** `Authorization: Bearer <accessToken>` (except public routes)
**Docs (dev):** `GET /api/docs`

## Response Envelope

Success:

```json
{ "success": true, "data": {}, "meta": { "requestId": "..." } }
```

Paginated success adds `meta.pagination: { page, limit, total, totalPages }`.
Error:

```json
{ "success": false, "error": { "code": "NOT_FOUND", "message": "...", "requestId": "..." } }
```

## Error Codes

`INTERNAL_ERROR`, `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMIT_EXCEEDED`, `PAYLOAD_TOO_LARGE`, `BAD_REQUEST`, `ORDER_VERSION_CONFLICT`, `DUPLICATE_OPERATION`, `DATABASE_ERROR`, `SERVICE_UNAVAILABLE`.

## Pagination

Query `?page=1&limit=20` (limit max 100). `X-Request-Id` is echoed on every response.

## Endpoints

### Auth (`/auth`)

| Method | Path                     | Permission       | Notes                                  |
| ------ | ------------------------ | ---------------- | -------------------------------------- |
| POST   | `/auth/login`            | public           | throttle 10/min                        |
| POST   | `/auth/activate`         | public           | one-time device activation             |
| POST   | `/auth/refresh`          | public           | rotates refresh token, reuse detection |
| POST   | `/auth/logout`           | auth             | revoke current session                 |
| GET    | `/auth/me`               | auth             | current profile + permissions          |
| POST   | `/auth/activation-codes` | `devices.manage` | issue code                             |
| POST   | `/auth/revoke-device`    | `devices.manage` | revoke device + sessions               |
| POST   | `/auth/revoke-session`   | `users.status`   | revoke a session                       |

### Health (`/health`)

| GET | `/health` | public | DB + version status |

### Fleet (`/vehicles`)

| POST | `/vehicles` | `vehicles.write` |
| GET | `/vehicles` | `vehicles.read` |
| GET | `/vehicles/:id` | `vehicles.read` |
| PATCH | `/vehicles/:id` | `vehicles.write` |
| DELETE | `/vehicles/:id` | `vehicles.write` | soft (status INACTIVE) |

### Workforce

| POST/GET | `/representatives` | `workforce.write` / `workforce.read` |
| GET/PATCH | `/representatives/:id` | `workforce.read` / `workforce.write` |
| POST/GET | `/drivers` | `workforce.write` / `workforce.read` |
| GET/PATCH | `/drivers/:id` | `workforce.read` / `workforce.write` |

### Orders (`/orders`)

| POST | `/orders` | `orders.write` |
| GET | `/orders` | `orders.read` |
| GET | `/orders/:id` | `orders.read` |
| GET | `/orders/:id/events` | `orders.read` |
| PATCH | `/orders/:id` | `orders.write` | body `version` (optimistic lock) |
| POST | `/orders/:id/status` | `orders.write` | validated transition + `version` |
| POST | `/orders/:id/archive` | `orders.archive` | soft archive + `version` |

### Trips (`/trips`)

| POST/GET | `/trips` | `trips.write` / `trips.read` |
| GET | `/trips/:id` | `trips.read` |
| GET | `/trips/:id/orders` | `trips.read` |
| POST | `/trips/:id/orders` | `trips.write` | BR-003 enforced |
| DELETE | `/trips/:id/orders/:orderId` | `trips.write` |
| POST | `/trips/:id/status` | `trips.write` | validated transition |

### Deliveries (`/deliveries`)

| POST | `/deliveries/events` | `deliveries.update` | idempotent (`idempotencyKey`) |
| GET | `/deliveries/orders/:orderId/events` | `orders.read` |

### Documents (`/documents`)

| POST/GET | `/documents` | `documents.upload` / `documents.read` |
| GET/DELETE | `/documents/:id` | `documents.read` / `documents.delete` |

### Messaging (`/messages`)

| POST | `/messages` | `messages.read_write` | idempotent |
| GET | `/messages/orders/:orderId` | `messages.read_write` |
| POST | `/messages/orders/:orderId/read` | `messages.read_write` |

### Sync (`/sync`)

| POST | `/sync/operations` | `sync.execute` | device-bound, idempotent |
| GET | `/sync/devices/:deviceId/operations` | `sync.execute` |

### Imports (`/imports`)

| POST/GET | `/imports` | `orders.import` |
| GET | `/imports/:id` | `orders.import` |
| POST | `/imports/:id/commit` | `orders.import` | rows → orders |

### Reports / Audit / System

| GET | `/reports/summary` | `reports.read` |
| GET | `/audit-logs` | `audit.read` |
| GET | `/system/settings` | `system.manage` |
| GET/PUT | `/system/settings/:key` | `system.manage` |
