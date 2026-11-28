class AppConfig {
  // Override at build time: flutter build apk --dart-define=API_BASE=https://api.example.com/api/v1
  // Defaults to the Android emulator host loopback for local development.
  static const String apiBase = String.fromEnvironment(
    'API_BASE',
    defaultValue: 'http://10.0.2.2:3000/api/v1',
  );
}