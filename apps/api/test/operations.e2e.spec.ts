import 'reflect-metadata';
import { Prisma } from '@prisma/client';
import { describe, expect, it, beforeEach } from 'vitest';
import { AppException, ErrorCode } from '../src/common/errors/error-codes';
import { VehiclesService } from '../src/modules/fleet/vehicles.service';
import { DriversService } from '../src/modules/workforce/drivers.service';
import { RepresentativesService } from '../src/modules/workforce/representatives.service';

const COMPANY_ID = 'company-1';

interface Row {
  id: string;
  [key: string]: unknown;
}

function p2002(): never {
  throw new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: 'test',
  });
}

function createMockPrisma() {
  const vehicles = new Map<string, Row>();
  const drivers = new Map<string, Row>();
  const representatives = new Map<string, Row>();
  const users = new Map<string, Row>();

  const makeId = () => `id-${Math.random().toString(36).slice(2)}`;

  const matchesUnique = (store: Map<string, Row>, where: Record<string, unknown>) => {
    for (const row of store.values()) {
      if (Object.entries(where).every(([k, v]) => row[k] === v)) return row;
    }
    return undefined;
  };

  const collection = (store: Map<string, Row>, uniqueKeys: string[] = []) => {
    const assertUnique = (data: Record<string, unknown>) => {
      for (const key of uniqueKeys) {
        if (data[key] === undefined || data[key] === null) continue;
        for (const row of store.values()) {
          if (row[key] === data[key]) p2002();
        }
      }
    };
    return {
      create: async ({ data }: any) => {
        assertUnique(data);
        const record: Row = { id: makeId(), ...data };
        store.set(record.id, record);
        return record;
      },
      findUnique: async ({ where }: any) => {
        if (where.id) return store.get(where.id) ?? null;
        return matchesUnique(store, where) ?? null;
      },
      findFirst: async ({ where }: any) => {
        const rows = [...store.values()];
        return (
          rows.find((r) => Object.entries(where ?? {}).every(([k, v]) => (r as any)[k] === v)) ??
          null
        );
      },
      findMany: async ({ where, skip, take }: any) => {
        let rows = [...store.values()];
        if (where?.status) rows = rows.filter((r) => r.status === where.status);
        if (where?.OR) {
          rows = rows.filter((r) =>
            where.OR.some((cond: any) =>
              Object.entries(cond).some(([k, v]) => {
                const val = r[k];
                if (v && typeof v === 'object' && 'contains' in v) {
                  return String(val ?? '').includes(String(v.contains));
                }
                return val === v;
              }),
            ),
          );
        }
        rows = rows.sort((a, b) =>
          String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')),
        );
        return rows.slice(skip ?? 0, (skip ?? 0) + (take ?? rows.length));
      },
      count: async ({ where }: any) => {
        let rows = [...store.values()];
        if (where?.status) rows = rows.filter((r) => r.status === where.status);
        return rows.length;
      },
      update: async ({ where, data }: any) => {
        const record = store.get(where.id);
        if (!record) throw new Error('Record not found');
        assertUnique(data);
        Object.assign(record, data);
        return record;
      },
    };
  };

  const client: any = {
    $transaction: async (arg: any) => {
      if (Array.isArray(arg)) return Promise.all(arg);
      return arg(client);
    },
    vehicle: collection(vehicles, ['plateNormalized']),
    driver: collection(drivers, ['phone', 'employeeCode']),
    representative: collection(representatives, ['userId', 'employeeCode']),
    user: {
      findUnique: async ({ where }: any) => users.get(where.id) ?? null,
      findFirst: async ({ where }: any) => {
        const u = users.get(where.id);
        if (!u) return null;
        return Object.entries(where ?? {}).every(([k, v]) => (u as any)[k] === v) ? u : null;
      },
    },
  };

  return { client, users };
}

describe('Mandob GO Operations: Fleet & Workforce (services)', () => {
  let prisma: ReturnType<typeof createMockPrisma>;
  let vehicles: VehiclesService;
  let drivers: DriversService;
  let representatives: RepresentativesService;

  beforeEach(() => {
    prisma = createMockPrisma();
    vehicles = new VehiclesService(prisma.client);
    drivers = new DriversService(prisma.client);
    representatives = new RepresentativesService(prisma.client);
  });

  it('creates a vehicle with normalized plate', async () => {
    const created = await vehicles.create(
      {
        plateLetters: 'abc',
        plateNumbers: '1234',
        vehicleType: 'Delivery Van',
        modelYear: 2022,
      },
      COMPANY_ID,
    );
    expect(created.plateNormalized).toBe('ABC1234');
  });

  it('rejects duplicate vehicle plate with CONFLICT', async () => {
    await vehicles.create(
      { plateLetters: 'xyz', plateNumbers: '9999', vehicleType: 'Truck' },
      COMPANY_ID,
    );
    await expect(
      vehicles.create(
        { plateLetters: 'xyz', plateNumbers: '9999', vehicleType: 'Truck' },
        COMPANY_ID,
      ),
    ).rejects.toMatchObject({ errorCode: ErrorCode.CONFLICT });
  });

  it('paginates, fetches, updates and deactivates vehicles', async () => {
    const a = await vehicles.create(
      { plateLetters: 'AAA', plateNumbers: '1', vehicleType: 'Van' },
      COMPANY_ID,
    );
    await vehicles.create(
      { plateLetters: 'BBB', plateNumbers: '2', vehicleType: 'Truck' },
      COMPANY_ID,
    );

    const list = await vehicles.findAll({ page: 1, limit: 10 }, COMPANY_ID);
    expect(list.pagination.total).toBe(2);
    expect(list.items).toHaveLength(2);

    const fetched = await vehicles.findOne(a.id, COMPANY_ID);
    expect(fetched.id).toBe(a.id);

    const updated = await vehicles.update(a.id, { vehicleType: 'Pickup' }, COMPANY_ID);
    expect(updated.vehicleType).toBe('Pickup');

    const deactivated = await vehicles.deactivate(a.id, COMPANY_ID);
    expect(deactivated.status).toBe('INACTIVE');
  });

  it('throws NOT_FOUND for missing vehicle', async () => {
    await expect(vehicles.findOne('missing', COMPANY_ID)).rejects.toMatchObject({
      errorCode: ErrorCode.NOT_FOUND,
    });
  });

  it('creates drivers and rejects duplicates', async () => {
    const d = await drivers.create(
      {
        name: 'Driver One',
        phone: '+201000000100',
        employeeCode: 'DRV-1',
      },
      COMPANY_ID,
    );
    expect(d.employeeCode).toBe('DRV-1');
    await expect(
      drivers.create(
        { name: 'Driver Two', phone: '+201000000100', employeeCode: 'DRV-2' },
        COMPANY_ID,
      ),
    ).rejects.toBeInstanceOf(AppException);
  });

  it('creates a representative only for an existing user', async () => {
    prisma.users.set('u1', {
      id: 'u1',
      name: 'Rep User',
      username: 'repuser',
      companyId: COMPANY_ID,
    });

    await expect(
      representatives.create({ userId: 'ghost', employeeCode: 'REP-1' }, COMPANY_ID),
    ).rejects.toMatchObject({ errorCode: ErrorCode.NOT_FOUND });

    const rep = await representatives.create({ userId: 'u1', employeeCode: 'REP-1' }, COMPANY_ID);
    expect(rep.employeeCode).toBe('REP-1');

    await expect(
      representatives.create({ userId: 'u1', employeeCode: 'REP-2' }, COMPANY_ID),
    ).rejects.toMatchObject({ errorCode: ErrorCode.CONFLICT });
  });
});
