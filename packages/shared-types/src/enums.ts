export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
}

export enum DevicePlatform {
  ANDROID = 'ANDROID',
  WINDOWS = 'WINDOWS',
}

export enum DeviceStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  REVOKED = 'REVOKED',
}

export enum EmployeeStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
}

export enum VehicleStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  MAINTENANCE = 'MAINTENANCE',
}

export enum OrderStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  DELIVERED = 'DELIVERED',
  REJECTED = 'REJECTED',
  POSTPONED = 'POSTPONED',
  RETURNED = 'RETURNED',
}

export enum TripStatus {
  DRAFT = 'DRAFT',
  PLANNED = 'PLANNED',
  ACTIVE = 'ACTIVE',
  REVIEW = 'REVIEW',
  CLOSED = 'CLOSED',
  CANCELLED = 'CANCELLED',
}

export enum SyncStatus {
  PENDING = 'PENDING',
  UPLOADING = 'UPLOADING',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  RETRY = 'RETRY',
  CONFLICT = 'CONFLICT',
  FAILED = 'FAILED',
}

export enum MessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  SYSTEM = 'SYSTEM',
}

export enum UploadStatus {
  PENDING = 'PENDING',
  UPLOADING = 'UPLOADING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum ImportJobStatus {
  UPLOADED = 'UPLOADED',
  PREVIEWED = 'PREVIEWED',
  COMMITTED = 'COMMITTED',
  FAILED = 'FAILED',
}

export enum BackupStatus {
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  VERIFIED = 'VERIFIED',
}
