import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { UserStatus } from '@prisma/client';
import { createHash, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { ErrorCode } from '../src/common/errors/error-codes';
import { PrismaService } from '../src/database/prisma.service';
import { loadAuthConfig } from '../src/config/auth.config';

interface Row {
  id: string;
  [key: string]: unknown;
}

function createMockPrisma() {
  const sessions = new Map<string, any>();
  const representatives = new Map<string, Row>();
  const trips = new Map<string, Row>();
  const tripOrders = new Map<string, Row>();
  const orders = new Map<string, Row>();
  const messages = new Map<string, Row>();
  const deliveryEvents = new Map<string, Row>();
  const documents = new Map<string, Row>();

  const makeId = () => randomUUID();

  const client: any = {
    isHealthy: async () => true,
    $connect: async () => undefined,
    $disconnect: async () => undefined,
    runInTransaction: async (fn: (tx: any) => Promise<any>) => fn(client),
    $transaction: async (arg: any) => (Array.isArray(arg) ? Promise.all(arg) : arg(client)),

    session: {
      findUnique: async ({ where }: any) => sessions.get(where.id) ?? null,
    },

    representative: {
      findUnique: async ({ where }: any) => {
        for (const r of representatives.values()) {
          if (r.userId === where.userId) return r;
        }
        return null;
      },
      findFirst: async ({ where }: any) => {
        for (const r of representatives.values()) {
          if (Object.entries(where ?? {}).every(([k, v]) => (r as any)[k] === v)) return r;
        }
        return null;
      },
    },

    order: {
      findUnique: async ({ where }: any) => orders.get(where.id) ?? null,
      findFirst: async ({ where }: any) => {
        const o = orders.get(where.id);
        if (!o) return null;
        return Object.entries(where ?? {}).every(([k, v]) => (o as any)[k] === v) ? o : null;
      },
    },

    trip: {
      findMany: async ({ where }: any) => {
        const rows = [...trips.values()].filter(
          (t) => t.representativeId === where.representativeId,
        );
        return rows.map((t) => ({
          ...t,
          _count: {
            tripOrders: [...tripOrders.values()].filter((to) => to.tripId === t.id && to.isActive)
              .length,
          },
        }));
      },
    },

    tripOrder: {
      count: async ({ where }: any) => {
        return [...tripOrders.values()].filter((to) => {
          if (!to.isActive) return false;
          const trip = trips.get(String(to.tripId));
          return trip?.representativeId === where.trip.representativeId;
        }).length;
      },
      findMany: async ({ where, skip, take }: any) => {
        const rows = [...tripOrders.values()]
          .filter((to) => {
            if (!to.isActive) return false;
            const trip = trips.get(String(to.tripId));
            return trip?.representativeId === where.trip.representativeId;
          })
          .sort((a, b) => Number(a.sequenceOrder) - Number(b.sequenceOrder));
        return rows.slice(skip ?? 0, (skip ?? 0) + (take ?? rows.length)).map((to) => ({
          ...to,
          order: orders.get(String(to.orderId)),
          trip: { id: to.tripId, tripNumber: trips.get(String(to.tripId))?.tripNumber },
        }));
      },
      findFirst: async ({ where }: any) => {
        for (const to of tripOrders.values()) {
          if (!to.isActive || to.orderId !== where.orderId) continue;
          const trip = trips.get(String(to.tripId));
          const repId = where.trip?.representativeId;
          const userId = where.trip?.representative?.userId;
          let match = false;
          if (repId) match = trip?.representativeId === repId;
          else if (userId) {
            const rep = representatives.get(String(trip?.representativeId));
            match = rep?.userId === userId;
          }
          if (match) {
            return {
              ...to,
              order: orders.get(String(to.orderId)),
              trip: { id: to.tripId, tripNumber: trip?.tripNumber },
            };
          }
        }
        return null;
      },
    },

    message: {
      create: async ({ data }: any) => {
        const record: Row = {
          id: makeId(),
          isRead: false,
          readAt: null,
          serverCreatedAt: new Date(),
          ...data,
        };
        messages.set(record.id, record);
        return record;
      },
      findUnique: async ({ where }: any) => {
        for (const m of messages.values()) {
          if (m.idempotencyKey === where.idempotencyKey) return m;
        }
        return null;
      },
      findFirst: async ({ where }: any) => {
        for (const m of messages.values()) {
          if (
            m.idempotencyKey === where.idempotencyKey &&
            (where.companyId === undefined || (m as any).companyId === where.companyId)
          )
            return m;
        }
        return null;
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const m of messages.values()) {
          if (
            m.orderId === where.orderId &&
            m.isRead === false &&
            m.senderId !== where.senderId.not
          ) {
            Object.assign(m, data);
            count++;
          }
        }
        return { count };
      },
      count: async ({ where }: any) =>
        [...messages.values()].filter((m) => m.orderId === where.orderId).length,
      findMany: async ({ where, skip, take }: any) => {
        const rows = [...messages.values()]
          .filter((m) => m.orderId === where.orderId)
          .sort((a, b) => String(b.serverCreatedAt).localeCompare(String(a.serverCreatedAt)));
        return rows.slice(skip ?? 0, (skip ?? 0) + (take ?? rows.length)).map((m) => ({
          ...m,
          attachments: [],
        }));
      },
    },

    deliveryEvent: {
      create: async ({ data }: any) => {
        const record: Row = { id: makeId(), serverReceivedAt: new Date(), ...data };
        deliveryEvents.set(record.id, record);
        return record;
      },
      findUnique: async ({ where }: any) => {
        for (const e of deliveryEvents.values()) {
          if (e.idempotencyKey === where.idempotencyKey) return e;
        }
        return null;
      },
      findFirst: async ({ where }: any) => {
        for (const e of deliveryEvents.values()) {
          if (
            e.idempotencyKey === where.idempotencyKey &&
            (where.companyId === undefined || (e as any).companyId === where.companyId)
          )
            return e;
        }
        return null;
      },
      count: async ({ where }: any) =>
        [...deliveryEvents.values()].filter((e) => e.orderId === where.orderId).length,
      findMany: async ({ where, skip, take }: any) => {
        const rows = [...deliveryEvents.values()]
          .filter((e) => e.orderId === where.orderId)
          .sort((a, b) => String(b.serverReceivedAt).localeCompare(String(a.serverReceivedAt)));
        return rows.slice(skip ?? 0, (skip ?? 0) + (take ?? rows.length));
      },
    },

    document: {
      create: async ({ data }: any) => {
        const record: Row = { id: makeId(), isDeleted: false, createdAt: new Date(), ...data };
        documents.set(record.id, record);
        return record;
      },
      findFirst: async ({ where }: any) => {
        for (const d of documents.values()) {
          if (where.id && d.id === where.id && !d.isDeleted) return d;
        }
        return null;
      },
      findUnique: async ({ where }: any) => documents.get(where.id) ?? null,
      findMany: async ({ where, skip, take }: any) => {
        const rows = [...documents.values()]
          .filter((d) => !d.isDeleted && (!where?.orderId || d.orderId === where.orderId))
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        return rows.slice(skip ?? 0, (skip ?? 0) + (take ?? rows.length));
      },
      update: async ({ where, data }: any) => {
        const record = documents.get(where.id);
        if (!record) throw new Error('Document not found');
        Object.assign(record, data);
        return record;
      },
    },
  };

  return {
    client,
    seed: {
      sessions,
      representatives,
      trips,
      tripOrders,
      orders,
      messages,
      deliveryEvents,
      documents,
    },
  };
}

describe('Mandob GO Collaboration: Messaging, Deliveries, Documents (e2e)', () => {
  let app: INestApplication;
  let jwt: JwtService;
  let storageDir: string;
  const mock = createMockPrisma();

  const repUserId = '44444444-4444-4444-8444-444444444444';
  const supUserId = '55555555-5555-4555-8555-555555555555';
  const orderId = '66666666-6666-4666-8666-666666666666';
  const tripId = '77777777-7777-4777-8777-777777777777';

  function sessionFor(userId: string, roleCode: string, permissions: string[]) {
    const id = randomUUID();
    mock.seed.sessions.set(id, {
      id,
      userId,
      deviceId: null,
      revokedAt: null,
      expiresAt: new Date(Date.now() + 3600_000),
      user: {
        id: userId,
        username: userId,
        name: roleCode,
        status: UserStatus.ACTIVE,
        role: {
          code: roleCode,
          rolePermissions: permissions.map((code) => ({ permission: { code } })),
        },
      },
      device: null,
    });
    return id;
  }

  function tokenFor(userId: string, roleCode: string, permissions: string[]): string {
    const sessionId = sessionFor(userId, roleCode, permissions);
    return jwt.sign(
      { sub: userId, sessionId, roleCode, deviceId: null },
      { secret: loadAuthConfig().jwtAccessSecret },
    );
  }

  beforeAll(async () => {
    process.env.SKIP_DB_CONNECT = 'true';
    storageDir = join(tmpdir(), `mandob-test-${randomUUID()}`);
    process.env.STORAGE_DIR = storageDir;

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(mock.client)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    jwt = moduleRef.get(JwtService);

    mock.seed.orders.set(orderId, {
      id: orderId,
      orderNumber: 'ORD-1',
      customerName: 'Customer',
      customerPhone: '+201000000000',
      address: 'Address',
      status: 'IN_PROGRESS',
      version: 1,
    });
    mock.seed.trips.set(tripId, {
      id: tripId,
      tripNumber: 'TRIP-1',
      representativeId: 'rep-profile',
      status: 'ACTIVE',
    });
    mock.seed.representatives.set('rep-profile', { id: 'rep-profile', userId: repUserId });
    mock.seed.tripOrders.set('to-1', {
      id: 'to-1',
      tripId,
      orderId,
      sequenceOrder: 1,
      isActive: true,
    });
  });

  afterAll(async () => {
    if (app) await app.close();
    await fs.rm(storageDir, { recursive: true, force: true }).catch(() => undefined);
  });

  it('sends an order message idempotently and lists it', async () => {
    const token = tokenFor(supUserId, 'SUPERVISOR', ['messages.read_write']);
    const idempotencyKey = randomUUID();
    const payload = {
      orderId,
      messageType: 'TEXT',
      content: 'On my way',
      clientCreatedAt: new Date().toISOString(),
      idempotencyKey,
    };

    const first = await request(app.getHttpServer())
      .post('/api/v1/messages')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(201);
    expect(first.body.data.id).toBeTruthy();

    const replay = await request(app.getHttpServer())
      .post('/api/v1/messages')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(201);
    expect(replay.body.data.id).toBe(first.body.data.id);

    const list = await request(app.getHttpServer())
      .get(`/api/v1/messages/orders/${orderId}?page=1&limit=10`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.meta.pagination.total).toBe(1);
  });

  it('records a delivery event idempotently and flags clock skew', async () => {
    const token = tokenFor(repUserId, 'DELIVERY_REP', ['deliveries.update', 'orders.read']);
    const payload = {
      orderId,
      eventType: 'DELIVERED',
      deviceEventAt: new Date(Date.now() - 60 * 60_000).toISOString(),
      deviceSequence: 1,
      idempotencyKey: randomUUID(),
    };

    const first = await request(app.getHttpServer())
      .post('/api/v1/deliveries/events')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(201);
    expect(first.body.data.duplicate).toBe(false);
    expect(first.body.data.isClockSkewed).toBe(true);

    const replay = await request(app.getHttpServer())
      .post('/api/v1/deliveries/events')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(201);
    expect(replay.body.data.duplicate).toBe(true);
    expect(replay.body.data.eventId).toBe(first.body.data.eventId);
  });

  it('exposes assigned trips/orders to the representative and blocks others', async () => {
    const repToken = tokenFor(repUserId, 'DELIVERY_REP', [
      'trips.read_assigned',
      'orders.read_assigned',
    ]);

    const trips = await request(app.getHttpServer())
      .get('/api/v1/mobile/my-trips')
      .set('Authorization', `Bearer ${repToken}`)
      .expect(200);
    // eslint-disable-next-line no-console
    expect(trips.body.data[0].activeOrders).toBe(1);

    const orders = await request(app.getHttpServer())
      .get('/api/v1/mobile/my-orders?page=1&limit=10')
      .set('Authorization', `Bearer ${repToken}`)
      .expect(200);
    expect(orders.body.data[0].order.id).toBe(orderId);

    const detail = await request(app.getHttpServer())
      .get(`/api/v1/mobile/orders/${orderId}`)
      .set('Authorization', `Bearer ${repToken}`)
      .expect(200);
    expect(detail.body.data.order.id).toBe(orderId);

    const otherOrder = randomUUID();
    const forbidden = await request(app.getHttpServer())
      .get(`/api/v1/mobile/orders/${otherOrder}`)
      .set('Authorization', `Bearer ${repToken}`)
      .expect(403);
    expect(forbidden.body.error.code).toBe(ErrorCode.FORBIDDEN);
  });

  it('completes a document upload session with checksum verification', async () => {
    const token = tokenFor(supUserId, 'SUPERVISOR', ['documents.upload', 'documents.read']);
    const content = Buffer.from('proof-of-delivery-image-bytes');
    const checksum = createHash('sha256').update(content).digest('hex');

    const session = await request(app.getHttpServer())
      .post('/api/v1/documents/upload-session')
      .set('Authorization', `Bearer ${token}`)
      .send({ fileName: 'proof.jpg', mimeType: 'image/jpeg', fileSize: content.length, orderId })
      .expect(201);
    const docId = session.body.data.id;
    expect(session.body.data.uploadStatus).toBe('PENDING');

    await request(app.getHttpServer())
      .put(`/api/v1/documents/${docId}/upload`)
      .set('Authorization', `Bearer ${token}`)
      .attach('file', content, 'proof.jpg')
      .expect(200);

    const wrong = await request(app.getHttpServer())
      .post(`/api/v1/documents/${docId}/complete`)
      .set('Authorization', `Bearer ${token}`)
      .send({ checksum: 'deadbeef' })
      .expect(400);
    expect(wrong.body.error.code).toBe(ErrorCode.BAD_REQUEST);

    const done = await request(app.getHttpServer())
      .post(`/api/v1/documents/${docId}/complete`)
      .set('Authorization', `Bearer ${token}`)
      .send({ checksum })
      .expect(201);
    expect(done.body.data.uploadStatus).toBe('COMPLETED');
  });
});
