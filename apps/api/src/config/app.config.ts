export interface AppConfig {
  nodeEnv: string;
  appVersion: string;
  port: number;
  apiPrefix: string;
  corsOrigins: string[];
  maxUploadSizeBytes: number;
  storageDir: string;
  rateLimitTtlMs: number;
  rateLimitMax: number;
}

export function loadAppConfig(): AppConfig {
  const rawOrigins = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
  const corsOrigins = rawOrigins
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  return {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    appVersion: process.env.APP_VERSION ?? '1.0.0',
    port: Number(process.env.API_PORT ?? 3000),
    apiPrefix: process.env.API_PREFIX ?? 'api/v1',
    corsOrigins,
    maxUploadSizeBytes: Number(process.env.MAX_UPLOAD_SIZE_BYTES ?? 10 * 1024 * 1024),
    storageDir: process.env.STORAGE_DIR ?? 'storage/uploads',
    rateLimitTtlMs: Number(process.env.RATE_LIMIT_TTL_MS ?? 60_000),
    rateLimitMax: Number(process.env.RATE_LIMIT_MAX ?? 120),
  };
}
