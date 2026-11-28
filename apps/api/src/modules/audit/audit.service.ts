import { Inject, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { buildPaginationMeta } from '../../common/dto/pagination.dto';

@Injectable()
export class AuditService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async record(entry: {
    companyId?: string | null;
    actorId?: string | null;
    entityType: string;
    entityId?: string | null;
    action: string;
    metadata?: Prisma.InputJsonValue;
    source?: string;
  }) {
    await this.prisma.auditLog.create({
      data: {
        companyId: entry.companyId ?? null,
        actorId: entry.actorId ?? null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ?? null,
        newData: entry.metadata,
        source: entry.source ?? 'API',
      },
    });
  }

  async findAll(query: { page: number; limit: number; entityType?: string }, companyId: string) {
    const where: Prisma.AuditLogWhereInput = { companyId };
    if (query.entityType) where.entityType = query.entityType;

    const [total, items] = await this.prisma.$transaction([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);
    return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
  }
}
