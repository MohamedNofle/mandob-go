import { Inject, Injectable } from '@nestjs/common';
import { SyncStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';

export interface IdempotencyCheckResult {
  alreadyProcessed: boolean;
  existingStatus?: SyncStatus;
}

@Injectable()
export class IdempotencyService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  /**
   * Checks whether an offline/API operationId was already recorded.
   */
  async checkOperation(operationId: string, companyId?: string): Promise<IdempotencyCheckResult> {
    const existing = await this.prisma.syncOperation.findFirst({
      where: { operationId, ...(companyId ? { companyId } : {}) },
      select: { status: true },
    });

    if (!existing) {
      return { alreadyProcessed: false };
    }

    return {
      alreadyProcessed:
        existing.status === SyncStatus.ACKNOWLEDGED || existing.status === SyncStatus.CONFLICT,
      existingStatus: existing.status,
    };
  }
}
