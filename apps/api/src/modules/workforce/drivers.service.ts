import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { Prisma, Driver } from '@prisma/client';
import { AppException, ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { buildPaginationMeta } from '../../common/dto/pagination.dto';
import { CreateDriverDto, UpdateDriverDto } from './dto/workforce.dto';

@Injectable()
export class DriversService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async create(dto: CreateDriverDto, companyId: string): Promise<Driver> {
    try {
      return await this.prisma.driver.create({
        data: {
          companyId,
          name: dto.name,
          phone: dto.phone,
          employeeCode: dto.employeeCode,
          licenseNumber: dto.licenseNumber ?? null,
          notes: dto.notes ?? null,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          ErrorCode.CONFLICT,
          'Driver with the same phone or employee code already exists',
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }

  async findAll(query: { page: number; limit: number; status?: string }, companyId: string) {
    const where: Prisma.DriverWhereInput = { companyId };
    if (query.status) {
      where.status = query.status as never;
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.driver.count({ where }),
      this.prisma.driver.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
  }

  async findOne(id: string, companyId: string): Promise<Driver> {
    const record = await this.prisma.driver.findFirst({ where: { id, companyId } });
    if (!record) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Driver not found', HttpStatus.NOT_FOUND);
    }
    return record;
  }

  async update(id: string, dto: UpdateDriverDto, companyId: string): Promise<Driver> {
    await this.findOne(id, companyId);
    const data: Prisma.DriverUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.phone !== undefined) data.phone = dto.phone;
    if (dto.employeeCode !== undefined) data.employeeCode = dto.employeeCode;
    if (dto.licenseNumber !== undefined) data.licenseNumber = dto.licenseNumber;
    if (dto.notes !== undefined) data.notes = dto.notes;
    if (dto.status !== undefined) data.status = dto.status;

    try {
      return await this.prisma.driver.update({ where: { id }, data });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          ErrorCode.CONFLICT,
          'Driver with the same phone or employee code already exists',
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }
}
