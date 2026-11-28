export interface AuthConfig {
  jwtAccessSecret: string;
  jwtAccessExpiresIn: string;
  jwtRefreshSecret: string;
  jwtRefreshExpiresIn: string;
  jwtRefreshExpiresInMs: number;
  activationCodeTtlHours: number;
  activationCodeHmacSecret: string;
}

function requireSecret(envValue: string | undefined, fallback: string, name: string): string {
  if (envValue && envValue.trim().length > 0) return envValue;
  if (process.env.NODE_ENV === 'production') {
    throw new Error(`${name} must be set in production`);
  }
  return fallback;
}

export function loadAuthConfig(): AuthConfig {
  return {
    jwtAccessSecret: requireSecret(
      process.env.JWT_ACCESS_SECRET,
      'dev-only-access-secret-change-in-production-64chars',
      'JWT_ACCESS_SECRET',
    ),
    jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
    jwtRefreshSecret: requireSecret(
      process.env.JWT_REFRESH_SECRET,
      'dev-only-refresh-secret-change-in-production-64chars',
      'JWT_REFRESH_SECRET',
    ),
    jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '30d',
    jwtRefreshExpiresInMs: Number(process.env.JWT_REFRESH_EXPIRES_MS ?? 30 * 24 * 60 * 60 * 1000),
    activationCodeTtlHours: Number(process.env.ACTIVATION_CODE_TTL_HOURS ?? 24),
    activationCodeHmacSecret: requireSecret(
      process.env.ACTIVATION_CODE_HMAC_SECRET,
      'dev-only-hmac-secret-change-in-production',
      'ACTIVATION_CODE_HMAC_SECRET',
    ),
  };
}
