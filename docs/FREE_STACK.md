# Free Stack — Zero-Cost Production Options

Mandob GO can be shipped without paid services. Replacements:

| Need                 | Paid option               | Free option                                                                      |
| -------------------- | ------------------------- | -------------------------------------------------------------------------------- |
| TLS certificates     | Commercial CA             | Caddy + Let's Encrypt (already configured).                                      |
| Email delivery       | SendGrid/Mailgun          | Self-hosted SMTP (Mailpit for dev, any free SMTP relay).                         |
| SMS / OTP            | Twilio                    | TOTP MFA (built-in, no SMS).                                                     |
| Object storage       | AWS S3                    | MinIO (self-hosted, S3-compatible) — `docker-compose.storage.yml`.               |
| Rate limiting store  | Redis Cloud               | Self-hosted Redis (single API instance uses in-memory).                          |
| Monitoring           | Datadog/Sentry            | Prometheus + Grafana + Loki (`docker-compose.monitoring.yml`).                   |
| CI/CD                | CircleCI/Travis           | GitHub Actions (free for public repos / generous free minutes).                  |
| Artifacts            | Artifactory               | GitHub Releases / GHCR.                                                          |
| Android distribution | Play Store ($25 one-time) | Direct APK on GitHub Releases, F-Droid (free), or self-hosted download page.     |
| Windows code signing | EV/OV certificate         | Self-signed or unsigned portable build + SHA256 checksums (SmartScreen warning). |
| Error tracking       | Sentry SaaS               | Self-hosted Sentry (optional) or Loki log search.                                |
| Hosting              | AWS/GCP                   | Oracle Cloud Free Tier, Google Cloud free tier, or on-prem.                      |

## Recommended free production topology

- Caddy (HTTPS) → API (Docker) → PostgreSQL (Docker).
- MinIO for documents (optional).
- Prometheus + Grafana + Loki for observability.
- GitHub Actions for build/release; GitHub Releases for APK + desktop binaries.

## Free Android distribution

1. Build signed AAB/APK with your upload keystore.
2. Attach `app-release.apk` to a GitHub Release.
3. Share the release URL or add an in-app "update" link.
4. For F-Droid, publish the source and include `fastlane/metadata` + `fdroid` build recipe.

## Free Windows distribution

- Ship `MandobGO-Portable.exe` + `SHA256SUMS.txt`.
- Optionally sign with a self-signed certificate for internal use:
  `New-SelfSignedCertificate -Type CodeSigningCert ...` (still shows a warning on other machines).
