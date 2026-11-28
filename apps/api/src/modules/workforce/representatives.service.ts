import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { Prisma, Representative } from '@prisma/client';
import { AppException, ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { buildPaginationMeta } from '../../common/dto/pagination.dto';
import { CreateRepresentativeDto, UpdateRepresentativeDto } from './dto/workforce.dto';

@Injectable()
export class RepresentativesService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async create(dto: CreateRepresentativeDto, companyId: string): Promise<Representative> {
    const user = await this.prisma.user.findFirst({
      where: { id: dto.userId, companyId },
      select: { id: true },
    });
    if (!user) {
      throw new AppException(
        ErrorCode.NOT_FOUND,
        'Linked user account not found',
        HttpStatus.NOT_FOUND,
      );
    }

    try {
      return await this.prisma.representative.create({
        data: {
          companyId,
          userId: dto.userId,
          employeeCode: dto.employeeCode,
          nationalId: dto.nationalId ?? null,
          hiredAt: dto.hiredAt ? new Date(dto.hiredAt) : null,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          ErrorCode.CONFLICT,
          'Representative with the same user or employee code already exists',
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }

  async findAll(query: { page: number; limit: number; status?: string }, companyId: string) {
    const where: Prisma.RepresentativeWhereInput = { companyId };
    if (query.status) {
      where.status = query.status as never;
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.representative.count({ where }),
      this.prisma.representative.findMany({
        where,
        include: { user: { select: { id: true, name: true, username: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
  }

  async findOne(id: string, companyId: string): Promise<Representative> {
    const record = await this.prisma.representative.findFirst({
      where: { id, companyId },
      include: { user: { select: { id: true, name: true, username: true } } },
    });
    if (!record) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Representative not found', HttpStatus.NOT_FOUND);
    }
    return record;
  }

  async update(
    id: string,
    dto: UpdateRepresentativeDto,
    companyId: string,
  ): Promise<Representative> {
    await this.findOne(id, companyId);
    const data: Prisma.RepresentativeUpdateInput = {};
    if (dto.employeeCode !== undefined) data.employeeCode = dto.employeeCode;
    if (dto.nationalId !== undefined) data.nationalId = dto.nationalId;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.hiredAt !== undefined) {
      data.hiredAt = dto.hiredAt ? new Date(dto.hiredAt) : null;
    }

    try {
      return await this.prisma.representative.update({ where: { id }, data });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          ErrorCode.CONFLICT,
          'Representative with the same employee code already exists',
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }
}
