import { PrismaClient, UserStatus } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const ROLES = [
  {
    code: 'SYSTEM_ADMIN',
    name: 'System Administrator',
    description: 'Full system setup, configuration, backups, and user/role administration',
    isSystem: true,
  },
  {
    code: 'COMPANY_MANAGER',
    name: 'Company Manager',
    description:
      'Full operational management of company workforce, fleet, orders, trips, and reports',
    isSystem: true,
  },
  {
    code: 'SUPERVISOR',
    name: 'Supervisor',
    description: 'Day-to-day management of orders, Excel imports, trips, messaging, and reviews',
    isSystem: true,
  },
  {
    code: 'DELIVERY_REP',
    name: 'Delivery Representative',
    description:
      'Field representative using Android app for assigned trips, deliveries, and order chat',
    isSystem: true,
  },
] as const;

const PERMISSIONS = [
  // Users & Devices
  { code: 'users.read', module: 'users', description: 'View user accounts' },
  { code: 'users.write', module: 'users', description: 'Create and update user accounts' },
  { code: 'users.status', module: 'users', description: 'Activate or deactivate user accounts' },
  {
    code: 'devices.manage',
    module: 'users',
    description: 'Issue activation codes and revoke devices',
  },

  // Workforce & Fleet
  { code: 'workforce.read', module: 'workforce', description: 'View representatives and drivers' },
  {
    code: 'workforce.write',
    module: 'workforce',
    description: 'Create and update representatives and drivers',
  },
  { code: 'vehicles.read', module: 'vehicles', description: 'View vehicles and trip history' },
  {
    code: 'vehicles.write',
    module: 'vehicles',
    description: 'Create, update, and change vehicle status',
  },

  // Orders & Imports
  { code: 'orders.read', module: 'orders', description: 'View all company orders' },
  { code: 'orders.read_assigned', module: 'orders', description: 'View only assigned orders' },
  { code: 'orders.write', module: 'orders', description: 'Create and edit orders' },
  { code: 'orders.import', module: 'orders', description: 'Import orders from Excel' },
  { code: 'orders.archive', module: 'orders', description: 'Archive orders' },

  // Trips
  { code: 'trips.read', module: 'trips', description: 'View all trips' },
  { code: 'trips.read_assigned', module: 'trips', description: 'View assigned trips' },
  { code: 'trips.write', module: 'trips', description: 'Create and manage trips and assignments' },
  { code: 'trips.close', module: 'trips', description: 'Review and close trips' },

  // Deliveries, Messaging & Documents
  {
    code: 'deliveries.update',
    module: 'deliveries',
    description: 'Record delivery status and events',
  },
  { code: 'messages.read_write', module: 'messaging', description: 'Read and send order messages' },
  {
    code: 'documents.upload',
    module: 'documents',
    description: 'Upload delivery and order documents',
  },
  { code: 'documents.read', module: 'documents', description: 'View and download documents' },
  { code: 'documents.delete', module: 'documents', description: 'Soft-delete documents' },

  // Companies
  { code: 'companies.manage', module: 'companies', description: 'Create and manage companies' },

  // Reports, Audit, Sync & System
  { code: 'reports.read', module: 'reports', description: 'View and export company reports' },
  {
    code: 'reports.read_personal',
    module: 'reports',
    description: 'View personal representative summary',
  },
  { code: 'audit.read', module: 'audit', description: 'View append-only audit logs' },
  {
    code: 'sync.execute',
    module: 'sync',
    description: 'Execute mobile offline sync bootstrap/push/pull',
  },
  { code: 'system.manage', module: 'system', description: 'Manage system settings and backups' },
] as const;

const ROLE_PERMISSION_MAP: Record<string, string[]> = {
  SYSTEM_ADMIN: PERMISSIONS.map((p) => p.code),
  COMPANY_MANAGER: PERMISSIONS.filter(
    (p) => p.code !== 'system.manage' && p.code !== 'companies.manage',
  ).map((p) => p.code),
  SUPERVISOR: [
    'workforce.read',
    'workforce.write',
    'devices.manage',
    'vehicles.read',
    'vehicles.write',
    'orders.read',
    'orders.write',
    'orders.import',
    'trips.read',
    'trips.write',
    'trips.close',
    'messages.read_write',
    'documents.upload',
    'documents.read',
    'reports.read',
  ],
  DELIVERY_REP: [
    'orders.read_assigned',
    'trips.read_assigned',
    'deliveries.update',
    'messages.read_write',
    'documents.upload',
    'documents.read',
    'reports.read_personal',
    'sync.execute',
  ],
};

const DEFAULT_SETTINGS = [
  {
    key: 'upload.max_file_size_bytes',
    value: { bytes: 10485760 },
    description: 'Maximum allowed upload size per document/image (default 10 MB)',
  },
  {
    key: 'trips.default_max_orders',
    value: { count: 20 },
    description: 'Default operational limit for orders per trip',
  },
  {
    key: 'orders.unique_order_number',
    value: { enforced: true },
    description: 'Enforce unique order numbers across company database',
  },
  {
    key: 'orders.delete_policy',
    value: { mode: 'ARCHIVE_ONLY' },
    description: 'Orders are archived rather than physically deleted',
  },
  {
    key: 'devices.max_active_per_rep',
    value: { count: 1 },
    description: 'Maximum active Android devices per representative',
  },
];

async function main(): Promise<void> {
  console.log('Seeding Mandob GO database...');

  // 1. Upsert Roles
  const roleMap = new Map<string, string>();
  for (const role of ROLES) {
    const record = await prisma.role.upsert({
      where: { code: role.code },
      update: { name: role.name, description: role.description, isSystem: role.isSystem },
      create: role,
    });
    roleMap.set(role.code, record.id);
  }

  // 2. Upsert Permissions
  const permissionMap = new Map<string, string>();
  for (const perm of PERMISSIONS) {
    const record = await prisma.permission.upsert({
      where: { code: perm.code },
      update: { module: perm.module, description: perm.description },
      create: perm,
    });
    permissionMap.set(perm.code, record.id);
  }

  // 3. Sync Role-Permission Assignments
  for (const [roleCode, permCodes] of Object.entries(ROLE_PERMISSION_MAP)) {
    const roleId = roleMap.get(roleCode);
    if (!roleId) continue;

    for (const permCode of permCodes) {
      const permissionId = permissionMap.get(permCode);
      if (!permissionId) continue;

      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId, permissionId } },
        update: {},
        create: { roleId, permissionId },
      });
    }
  }

  // 4. Upsert Default System Settings
  for (const setting of DEFAULT_SETTINGS) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: { description: setting.description },
      create: setting,
    });
  }

  // 5. Seed Initial System Admin (only if username does not exist)
  const adminRoleId = roleMap.get('SYSTEM_ADMIN');
  const adminUsername = process.env.SEED_ADMIN_USERNAME || 'admin';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'MandobAdmin@2026!';
  const adminPhone = process.env.SEED_ADMIN_PHONE || '+201000000000';

  if (adminRoleId) {
    const company = await prisma.company.upsert({
      where: { id: '00000000-0000-0000-0000-000000000001' },
      update: {},
      create: { id: '00000000-0000-0000-0000-000000000001', name: 'Default' },
    });
    const existingAdmin = await prisma.user.findUnique({
      where: { username: adminUsername },
    });

    if (!existingAdmin) {
      const passwordHash = await argon2.hash(adminPassword, {
        type: argon2.argon2id,
      });

      await prisma.user.create({
        data: {
          companyId: company.id,
          name: 'System Administrator',
          username: adminUsername,
          phone: adminPhone,
          passwordHash,
          roleId: adminRoleId,
          status: UserStatus.ACTIVE,
        },
      });
      console.log(`Created initial admin user: ${adminUsername}`);
    } else {
      console.log(`Admin user '${adminUsername}' already exists; skipping.`);
    }
  }

  console.log('Database seeding completed.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
