#!/usr/bin/env bash
# Generate an Android upload keystore for release signing.
# Usage: ./infrastructure/generate-android-keystore.sh
set -euo pipefail

OUT="apps/mobile/android/upload-keystore.jks"
if [[ -f "$OUT" ]]; then
  echo "Keystore already exists: $OUT" >&2
  exit 1
fi

keytool -genkeypair -v \
  -keystore "$OUT" \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias mandob-go \
  -dname "CN=Mandob GO, O=Mandob GO, C=EG"

cat <<'EOF'
Next:
1. Copy apps/mobile/android/key.properties.example to apps/mobile/android/key.properties
2. Set storePassword/keyPassword/keyAlias=mandob-go/storeFile=../upload-keystore.jks
3. Build: flutter build appbundle --release --dart-define=API_BASE=https://api.example.com/api/v1
EOF