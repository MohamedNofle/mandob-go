import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DevicePlatform, DeviceStatus, UserStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { ErrorCode } from '../src/common/errors/error-codes';
import { PrismaService } from '../src/database/prisma.service';
import { PasswordService } from '../src/modules/auth/services/password.service';

interface MemUser {
  id: string;
  name: string;
  username: string;
  phone: string;
  companyId: string;
  company?: { id: string; name: string };
  passwordHash: string | null;
  failedLoginAttempts: number;
  lockedUntil: Date | null;
  status: UserStatus;
  role: {
    code: string;
    rolePermissions: { permission: { code: string } }[];
  };
}

interface MemDevice {
  id: string;
  userId: string;
  companyId: string;
  deviceIdentifier: string;
  platform: DevicePlatform;
  model: string | null;
  appVersion: string | null;
  status: DeviceStatus;
  activatedAt: Date | null;
  revokedAt: Date | null;
  lastSeenAt: Date | null;
}

interface MemActivationCode {
  id: string;
  userId: string;
  issuedById: string;
  codeHash: string;
  expiresAt: Date;
  usedAt: Date | null;
  usedDeviceId: string | null;
  revokedAt: Date | null;
}

interface MemSession {
  id: string;
  userId: string;
  deviceId: string | null;
  refreshTokenHash: string;
  tokenFamilyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  revokeReason: string | null;
}

describe('Mandob GO Auth & RBAC (Phase 04)', () => {
  let app: INestApplication;
  let passwordService: PasswordService;

  const users = new Map<string, MemUser>();
  const devices = new Map<string, MemDevice>();
  const activationCodes = new Map<string, MemActivationCode>();
  const sessions = new Map<string, MemSession>();

  const supervisorId = '11111111-1111-4111-8111-111111111111';
  const repId = '22222222-2222-4222-8222-222222222222';
  const suspendedId = '33333333-3333-4333-8333-333333333333';
  const companyId = '00000000-0000-0000-0000-000000000001';

  function createMockPrisma() {
    const client: any = {
      isHealthy: async () => true,
      $connect: async () => undefined,
      $disconnect: async () => undefined,
      runInTransaction: async (fn: (tx: any) => Promise<any>) => fn(client),
      user: {
        findFirst: async ({ where }: any) => {
          const orList = where.OR ?? [];
          for (const u of users.values()) {
            for (const cond of orList) {
              if (cond.username && u.username === cond.username) return u;
              if (cond.phone && u.phone === cond.phone) return u;
            }
          }
          if (where.id) {
            const u = users.get(where.id);
            if (u && Object.entries(where).every(([k, v]) => (u as any)[k] === v)) return u;
          }
          return null;
        },
        findUnique: async ({ where }: any) => users.get(where.id) ?? null,
        update: async ({ where, data }: any) => {
          const u = users.get(where.id);
          if (!u) throw new Error('User not found');
          Object.assign(u, data);
          return u;
        },
      },
      session: {
        create: async ({ data }: any) => {
          const record: MemSession = {
            id: data.id ?? randomUUID(),
            userId: data.userId,
            deviceId: data.deviceId ?? null,
            refreshTokenHash: data.refreshTokenHash,
            tokenFamilyId: data.tokenFamilyId,
            expiresAt: data.expiresAt,
            revokedAt: null,
            revokeReason: null,
          };
          sessions.set(record.id, record);
          return record;
        },
        findUnique: async ({ where }: any) => {
          const s = sessions.get(where.id);
          if (!s) return null;
          return {
            ...s,
            user: users.get(s.userId) ?? null,
            device: s.deviceId ? (devices.get(s.deviceId) ?? null) : null,
          };
        },
        update: async ({ where, data }: any) => {
          const s = sessions.get(where.id);
          if (!s) throw new Error('Session not found');
          Object.assign(s, data);
          return s;
        },
        updateMany: async ({ where, data }: any) => {
          let count = 0;
          for (const s of sessions.values()) {
            const matchId = !where.id || s.id === where.id;
            const matchFamily = !where.tokenFamilyId || s.tokenFamilyId === where.tokenFamilyId;
            const matchDevice = !where.deviceId || s.deviceId === where.deviceId;
            const matchRevoked = where.revokedAt === undefined || s.revokedAt === where.revokedAt;
            if (matchId && matchFamily && matchDevice && matchRevoked) {
              Object.assign(s, data);
              count++;
            }
          }
          return { count };
        },
      },
      activationCode: {
        create: async ({ data }: any) => {
          const record: MemActivationCode = {
            id: randomUUID(),
            userId: data.userId,
            issuedById: data.issuedById,
            codeHash: data.codeHash,
            expiresAt: data.expiresAt,
            usedAt: null,
            usedDeviceId: null,
            revokedAt: null,
          };
          activationCodes.set(record.id, record);
          return record;
        },
        findUnique: async ({ where }: any) => {
          for (const c of activationCodes.values()) {
            if (c.codeHash === where.codeHash) {
              return { ...c, user: users.get(c.userId) ?? null };
            }
          }
          return null;
        },
        updateMany: async ({ where, data }: any) => {
          const c = activationCodes.get(where.id);
          if (!c || (where.usedAt === null && c.usedAt !== null)) {
            return { count: 0 };
          }
          Object.assign(c, data);
          return { count: 1 };
        },
        update: async ({ where, data }: any) => {
          const c = activationCodes.get(where.id);
          if (!c) throw new Error('Code not found');
          Object.assign(c, data);
          return c;
        },
      },
      device: {
        upsert: async ({ where, update, create }: any) => {
          for (const d of devices.values()) {
            if (d.deviceIdentifier === where.deviceIdentifier) {
              Object.assign(d, update);
              return d;
            }
          }
          const created: MemDevice = {
            id: randomUUID(),
            userId: create.userId,
            companyId: create.companyId ?? companyId,
            deviceIdentifier: create.deviceIdentifier,
            platform: create.platform,
            model: create.model ?? null,
            appVersion: create.appVersion ?? null,
            status: create.status,
            activatedAt: create.activatedAt ?? null,
            revokedAt: null,
            lastSeenAt: create.lastSeenAt ?? null,
          };
          devices.set(created.id, created);
          return created;
        },
        findUnique: async ({ where }: any) => devices.get(where.id) ?? null,
        findFirst: async ({ where }: any) => {
          for (const d of devices.values()) {
            if (Object.entries(where ?? {}).every(([k, v]) => (d as any)[k] === v)) {
              return d;
            }
          }
          return null;
        },
        create: async ({ data }: any) => {
          const created: MemDevice = {
            id: randomUUID(),
            userId: data.userId,
            companyId: data.companyId ?? companyId,
            deviceIdentifier: data.deviceIdentifier,
            platform: data.platform,
            model: data.model ?? null,
            appVersion: data.appVersion ?? null,
            status: data.status,
            activatedAt: data.activatedAt ?? null,
            revokedAt: null,
            lastSeenAt: data.lastSeenAt ?? null,
          };
          devices.set(created.id, created);
          return created;
        },
        update: async ({ where, data }: any) => {
          const d = devices.get(where.id);
          if (!d) throw new Error('Device not found');
          Object.assign(d, data);
          return d;
        },
      },
    };
    return client;
  }

  beforeAll(async () => {
    process.env.SKIP_DB_CONNECT = 'true';
    const mockPrisma = createMockPrisma();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    passwordService = moduleRef.get(PasswordService);
    const supervisorHash = await passwordService.hash('SuperPass@123');
    const suspendedHash = await passwordService.hash('Suspended@123');

    users.set(supervisorId, {
      id: supervisorId,
      name: 'Supervisor User',
      username: 'supervisor1',
      phone: '+201000000001',
      passwordHash: supervisorHash,
      failedLoginAttempts: 0,
      lockedUntil: null,
      companyId,
      company: { id: companyId, name: 'Default' },
      status: UserStatus.ACTIVE,
      role: {
        code: 'SUPERVISOR',
        rolePermissions: [
          { permission: { code: 'devices.manage' } },
          { permission: { code: 'orders.read' } },
        ],
      },
    });

    users.set(repId, {
      id: repId,
      name: 'Field Rep',
      username: 'rep1',
      phone: '+201000000002',
      passwordHash: null,
      failedLoginAttempts: 0,
      lockedUntil: null,
      companyId,
      company: { id: companyId, name: 'Default' },
      status: UserStatus.ACTIVE,
      role: {
        code: 'DELIVERY_REP',
        rolePermissions: [{ permission: { code: 'orders.read_assigned' } }],
      },
    });

    users.set(suspendedId, {
      id: suspendedId,
      name: 'Suspended User',
      username: 'suspended1',
      phone: '+201000000003',
      passwordHash: suspendedHash,
      failedLoginAttempts: 0,
      lockedUntil: null,
      companyId,
      company: { id: companyId, name: 'Default' },
      status: UserStatus.SUSPENDED,
      role: {
        code: 'SUPERVISOR',
        rolePermissions: [],
      },
    });
  });

  beforeEach(() => {
    devices.clear();
    activationCodes.clear();
    sessions.clear();
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it('hashes and verifies passwords using Argon2id', async () => {
    const hash = await passwordService.hash('MySecret@2026');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(await passwordService.verify(hash, 'MySecret@2026')).toBe(true);
    expect(await passwordService.verify(hash, 'WrongPass')).toBe(false);
  });

  it('logs in active supervisor, rejects invalid password and suspended users', async () => {
    const ok = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'supervisor1', password: 'SuperPass@123' })
      .expect(200);

    expect(ok.body.data.accessToken).toBeTruthy();
    expect(ok.body.data.refreshToken).toBeTruthy();
    expect(ok.body.data.user.roleCode).toBe('SUPERVISOR');

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'supervisor1', password: 'WrongPassword' })
      .expect(401);

    const suspended = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'suspended1', password: 'Suspended@123' })
      .expect(403);
    expect(suspended.body.error.code).toBe(ErrorCode.FORBIDDEN);
  });

  it('rotates refresh tokens and revokes token family on reuse', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'supervisor1', password: 'SuperPass@123' })
      .expect(200);

    const firstRefresh = login.body.data.refreshToken;

    const rotated = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: firstRefresh })
      .expect(200);

    expect(rotated.body.data.accessToken).toBeTruthy();
    expect(rotated.body.data.refreshToken).not.toBe(firstRefresh);

    // Replaying the old refresh token must fail and revoke the family.
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: firstRefresh })
      .expect(401);

    // The newly rotated token must also now be revoked because the family was compromised.
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rotated.body.data.refreshToken })
      .expect(401);
  });

  it('enforces one-time activation code, device revocation, and RBAC permissions', async () => {
    // 1. Unauthenticated request is rejected
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);

    // 2. Supervisor logs in and issues an activation code for rep1
    const supLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'supervisor1', password: 'SuperPass@123' })
      .expect(200);

    const supToken = supLogin.body.data.accessToken;

    const issued = await request(app.getHttpServer())
      .post('/api/v1/auth/activation-codes')
      .set('Authorization', `Bearer ${supToken}`)
      .send({ userId: repId })
      .expect(201);

    const code = issued.body.data.activationCode;
    expect(code).toHaveLength(8);

    // 3. Representative activates Android device
    const activated = await request(app.getHttpServer())
      .post('/api/v1/auth/activate')
      .send({
        activationCode: code,
        deviceIdentifier: 'android-dev-001',
        platform: DevicePlatform.ANDROID,
        model: 'Samsung A54',
      })
      .expect(200);

    const repToken = activated.body.data.accessToken;
    const deviceId = activated.body.data.device.id;

    // 4. Replaying the same activation code is rejected (AUTH-019)
    await request(app.getHttpServer())
      .post('/api/v1/auth/activate')
      .send({
        activationCode: code,
        deviceIdentifier: 'android-dev-002',
        platform: DevicePlatform.ANDROID,
      })
      .expect(401);

    // 5. Representative cannot access supervisor-only endpoint (RBAC AUTH-028)
    const forbidden = await request(app.getHttpServer())
      .post('/api/v1/auth/activation-codes')
      .set('Authorization', `Bearer ${repToken}`)
      .send({ userId: repId })
      .expect(403);
    expect(forbidden.body.error.code).toBe(ErrorCode.FORBIDDEN);

    // 6. Supervisor revokes the device; rep's active session is blocked, user stays ACTIVE
    await request(app.getHttpServer())
      .post('/api/v1/auth/revoke-device')
      .set('Authorization', `Bearer ${supToken}`)
      .send({ deviceId, reason: 'Lost phone' })
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${repToken}`)
      .expect(401);

    expect(users.get(repId)?.status).toBe(UserStatus.ACTIVE);
  });
});
