# Store Listing — Mandob GO

## Short description

Offline-first delivery operations app for representatives: trips, orders, proof of delivery.

## Full description

Mandob GO is the field companion for distribution teams. Representatives can:

- Activate securely with a one-time code.
- View assigned trips and orders (offline-first with SQLite).
- Update delivery status, capture proof-of-delivery photos, and message dispatch.
- Sync automatically when connectivity returns.

## Category

Business / Productivity

## Content rating

Everyone (no ads, no in-app purchases)

## Permissions

- Internet: sync with the Mandob GO API.
- Camera/Photos: proof-of-delivery attachments (image_picker).

## Data safety

- Collects: name, phone, device identifier, operational activity.
- Data is encrypted in transit (TLS) and at rest (device storage).
- No data sold; no advertising.

## Contact

- Support: <support@example.com>
- Privacy policy: <https://example.com/privacy>

## Notes

- Package: `com.mandob.go.mobile`
- Requires Android 6.0+ (minSdk from Flutter).
- Provide a signed release AAB with an upload keystore (see infrastructure/generate-android-keystore.sh).
