import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { ImportJob, ImportJobStatus, Prisma } from '@prisma/client';
import { AppException, ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { buildPaginationMeta } from '../../common/dto/pagination.dto';
import { CommitImportJobDto, CreateImportJobDto } from './dto/import.dto';

@Injectable()
export class ImportsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async create(
    dto: CreateImportJobDto,
    uploadedById: string,
    companyId: string,
  ): Promise<ImportJob> {
    return this.prisma.importJob.create({
      data: {
        companyId,
        fileName: dto.fileName,
        storageKey: dto.storageKey,
        uploadedById,
        status: ImportJobStatus.UPLOADED,
      },
    });
  }

  async findOne(id: string, companyId: string): Promise<ImportJob> {
    const job = await this.prisma.importJob.findFirst({ where: { id, companyId } });
    if (!job) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Import job not found', HttpStatus.NOT_FOUND);
    }
    return job;
  }

  async findAll(query: { page: number; limit: number; status?: string }, companyId: string) {
    const where: Prisma.ImportJobWhereInput = { companyId };
    if (query.status) where.status = query.status as never;

    const [total, items] = await this.prisma.$transaction([
      this.prisma.importJob.count({ where }),
      this.prisma.importJob.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);
    return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
  }

  async commit(
    id: string,
    dto: CommitImportJobDto,
    actorId: string,
    companyId: string,
  ): Promise<ImportJob> {
    const job = await this.findOne(id, companyId);
    if (job.status !== ImportJobStatus.UPLOADED && job.status !== ImportJobStatus.PREVIEWED) {
      throw new AppException(
        ErrorCode.CONFLICT,
        'Import job is not in a committable state',
        HttpStatus.CONFLICT,
      );
    }

    let validRows = 0;
    let invalidRows = 0;
    let duplicateRows = 0;
    const errors: { row: number; reason: string }[] = [];

    const seen = new Set<string>();
    const toCreate: {
      orderNumber: string;
      customerName: string;
      customerPhone: string;
      address: string;
    }[] = [];

    dto.rows.forEach((row, index) => {
      if (!row.orderNumber || !row.customerName || !row.customerPhone || !row.address) {
        invalidRows++;
        errors.push({ row: index + 1, reason: 'Missing required fields' });
        return;
      }
      if (seen.has(row.orderNumber)) {
        duplicateRows++;
        errors.push({ row: index + 1, reason: 'Duplicate order number in file' });
        return;
      }
      seen.add(row.orderNumber);
      toCreate.push({
        orderNumber: row.orderNumber,
        customerName: row.customerName,
        customerPhone: row.customerPhone,
        address: row.address,
      });
    });

    await this.prisma.runInTransaction(async (tx) => {
      for (const row of toCreate) {
        try {
          await tx.order.create({
            data: { ...row, companyId, importJobId: id, createdById: actorId },
          });
          validRows++;
        } catch (error) {
          if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
            duplicateRows++;
            errors.push({ row: 0, reason: `Order ${row.orderNumber} already exists` });
          } else {
            throw error;
          }
        }
      }

      await tx.importJob.update({
        where: { id },
        data: {
          totalRows: dto.rows.length,
          validRows,
          invalidRows,
          duplicateRows,
          status: ImportJobStatus.COMMITTED,
          committedAt: new Date(),
          columnMapping: (dto.columnMapping as Prisma.InputJsonValue) ?? undefined,
          errorReport: { errors } as Prisma.InputJsonValue,
        },
      });
    });

    return this.findOne(id, companyId);
  }
}
