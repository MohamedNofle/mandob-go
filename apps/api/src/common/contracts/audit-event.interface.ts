export const AUDIT_WRITER = Symbol('AUDIT_WRITER');

export interface AuditEventPayload {
  actorId?: string | null;
  deviceId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  previousData?: Record<string, unknown> | null;
  newData?: Record<string, unknown> | null;
  source: 'DESKTOP' | 'MOBILE' | 'SYSTEM' | 'API';
  ipAddress?: string | null;
  requestId?: string | null;
}

export interface AuditWriter {
  record(event: AuditEventPayload): Promise<void>;
}
