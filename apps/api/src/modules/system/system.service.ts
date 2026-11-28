import { Inject, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class SystemService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.systemSetting.findMany({ orderBy: { key: 'asc' } });
  }

  async get(key: string) {
    return this.prisma.systemSetting.findUnique({ where: { key } });
  }

  async update(key: string, value: Record<string, unknown>, actorId: string) {
    const data = {
      value: value as Prisma.InputJsonValue,
      updatedById: actorId,
      updatedAt: new Date(),
    };
    return this.prisma.systemSetting.upsert({
      where: { key },
      update: data,
      create: { key, value: data.value, updatedById: actorId },
    });
  }
}
