# Mandob GO — Mobile (Android)

Offline-first representative app built with **Flutter + SQLite** (Phase 09 & 10).

## Status

Source code is complete (login + dashboard). Building/running requires the **Flutter SDK**:

1. Install Flutter: https://docs.flutter.dev/get-started/install
2. `flutter pub get`
3. `flutter run` (emulator or device)

## Structure

- `lib/config.dart` — API base URL (`10.0.2.2:3000` for Android emulator → host).
- `lib/services/api_client.dart` — HTTP client with bearer token + error mapping.
- `lib/screens/login_screen.dart` — login.
- `lib/screens/dashboard_screen.dart` — summary stats, orders, trips (pull-to-refresh).
- `lib/api.dart` — shared `ApiClient` instance.

## Configuration

- Emulator: `http://10.0.2.2:3000/api/v1`.
- Physical device: set your machine LAN IP in `lib/config.dart`.

## Next (offline-first)

- Add `sqflite` for local persistence and an outbox that pushes via `/sync/operations`
  and `/deliveries/events` (both idempotent by client-generated keys).
