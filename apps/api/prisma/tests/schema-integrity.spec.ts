import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const schemaPath = resolve(__dirname, '../schema.prisma');
const constraintsPath = resolve(__dirname, '../constraints.sql');
const schemaContent = readFileSync(schemaPath, 'utf-8');
const constraintsContent = readFileSync(constraintsPath, 'utf-8');

describe('Mandob GO Prisma Schema Verification (Phase 02)', () => {
  const requiredModels = [
    'Role',
    'Permission',
    'RolePermission',
    'User',
    'Device',
    'ActivationCode',
    'Session',
    'Representative',
    'Driver',
    'Vehicle',
    'Order',
    'OrderEvent',
    'Trip',
    'TripOrder',
    'DeliveryEvent',
    'Document',
    'Message',
    'MessageAttachment',
    'AuditLog',
    'SyncOperation',
    'ImportJob',
    'SystemSetting',
    'BackupRecord',
  ];

  it('defines all required core domain and system models', () => {
    for (const model of requiredModels) {
      expect(schemaContent).toContain(`model ${model} {`);
    }
  });

  it('defines all required operational enums', () => {
    const requiredEnums = [
      'UserStatus',
      'DevicePlatform',
      'DeviceStatus',
      'EmployeeStatus',
      'VehicleStatus',
      'OrderStatus',
      'TripStatus',
      'SyncStatus',
      'MessageType',
      'UploadStatus',
      'ImportJobStatus',
      'BackupStatus',
    ];
    for (const enumName of requiredEnums) {
      expect(schemaContent).toContain(`enum ${enumName} {`);
    }
  });

  it('uses UUID primary keys and UTC Timestamptz fields', () => {
    expect(schemaContent).toContain('@default(uuid()) @db.Uuid');
    expect(schemaContent).toContain('@db.Timestamptz(3)');
  });

  it('enforces per-company idempotency keys on offline-capable tables', () => {
    expect(schemaContent).toMatch(
      /model DeliveryEvent[\s\S]*?idempotencyKey\s+String[\s\S]*?@@unique\(\[companyId, idempotencyKey\]\)/,
    );
    expect(schemaContent).toMatch(
      /model Message[\s\S]*?idempotencyKey\s+String[\s\S]*?@@unique\(\[companyId, idempotencyKey\]\)/,
    );
    expect(schemaContent).toMatch(
      /model SyncOperation[\s\S]*?operationId\s+String[\s\S]*?@@unique\(\[companyId, operationId\]\)/,
    );
  });

  it('enforces BR-003 active trip order uniqueness and audit_logs immutability in SQL constraints', () => {
    expect(constraintsContent).toContain('uq_trip_orders_active_order');
    expect(constraintsContent).toContain('WHERE is_active = true');
    expect(constraintsContent).toContain('trg_audit_logs_immutable');
  });
});
