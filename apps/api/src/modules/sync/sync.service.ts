import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { Prisma, SyncStatus } from '@prisma/client';
import { AppException, ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { buildPaginationMeta } from '../../common/dto/pagination.dto';
import { PushSyncOperationDto } from './dto/sync.dto';

@Injectable()
export class SyncService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async push(dto: PushSyncOperationDto, actorId: string, deviceId: string, companyId: string) {
    const device = await this.prisma.device.findFirst({
      where: { id: deviceId, companyId },
      select: { id: true, userId: true, status: true },
    });
    if (!device || device.userId !== actorId || device.status !== 'ACTIVE') {
      throw new AppException(
        ErrorCode.FORBIDDEN,
        'Device is not active for this user',
        HttpStatus.FORBIDDEN,
      );
    }

    const existing = await this.prisma.syncOperation.findFirst({
      where: { operationId: dto.operationId, companyId },
    });
    if (existing) {
      return { operationId: existing.operationId, status: existing.status, duplicate: true };
    }

    try {
      const op = await this.prisma.syncOperation.create({
        data: {
          companyId,
          operationId: dto.operationId,
          deviceId,
          actorId,
          entityType: dto.entityType,
          entityId: dto.entityId,
          operationType: dto.operationType,
          deviceSequence: BigInt(dto.deviceSequence),
          payload: dto.payload as Prisma.InputJsonValue,
          clientCreatedAt: new Date(dto.clientCreatedAt),
          status: SyncStatus.ACKNOWLEDGED,
          processedAt: new Date(),
        },
      });
      return { operationId: op.operationId, status: op.status, duplicate: false };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const raced = await this.prisma.syncOperation.findFirst({
          where: { operationId: dto.operationId, companyId },
          select: { operationId: true, status: true },
        });
        return { operationId: dto.operationId, status: raced?.status, duplicate: true };
      }
      throw error;
    }
  }

  async listByDevice(deviceId: string, query: { page: number; limit: number }, companyId: string) {
    const [total, items] = await this.prisma.$transaction([
      this.prisma.syncOperation.count({ where: { deviceId, companyId } }),
      this.prisma.syncOperation.findMany({
        where: { deviceId, companyId },
        orderBy: { serverReceivedAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);
    return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
  }
}
