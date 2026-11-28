import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { Prisma, Vehicle, VehicleStatus } from '@prisma/client';
import { AppException, ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { CreateVehicleDto, UpdateVehicleDto } from './dto/vehicle.dto';

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

function normalizePlate(letters: string, numbers: string): string {
  return `${letters}${numbers}`.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

@Injectable()
export class VehiclesService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async create(dto: CreateVehicleDto, companyId: string): Promise<Vehicle> {
    const plateNormalized = normalizePlate(dto.plateLetters, dto.plateNumbers);
    try {
      return await this.prisma.vehicle.create({
        data: {
          companyId,
          plateLetters: dto.plateLetters.toUpperCase().trim(),
          plateNumbers: dto.plateNumbers.trim(),
          plateNormalized,
          vehicleType: dto.vehicleType,
          modelYear: dto.modelYear ?? null,
          notes: dto.notes ?? null,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          ErrorCode.CONFLICT,
          'A vehicle with the same plate already exists',
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }

  async findAll(
    query: {
      page: number;
      limit: number;
      status?: VehicleStatus;
      search?: string;
    },
    companyId: string,
  ): Promise<PaginatedResult<Vehicle>> {
    const where: Prisma.VehicleWhereInput = { companyId };
    if (query.status) {
      where.status = query.status;
    }
    if (query.search) {
      const term = query.search.trim();
      where.OR = [
        { plateNormalized: { contains: term.toUpperCase() } },
        { vehicleType: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.vehicle.count({ where }),
      this.prisma.vehicle.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async findOne(id: string, companyId: string): Promise<Vehicle> {
    const vehicle = await this.prisma.vehicle.findFirst({ where: { id, companyId } });
    if (!vehicle) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Vehicle not found', HttpStatus.NOT_FOUND);
    }
    return vehicle;
  }

  async update(id: string, dto: UpdateVehicleDto, companyId: string): Promise<Vehicle> {
    await this.findOne(id, companyId);

    const data: Prisma.VehicleUpdateInput = {};
    if (dto.plateLetters !== undefined || dto.plateNumbers !== undefined) {
      const current = await this.findOne(id, companyId);
      const letters = (dto.plateLetters ?? current.plateLetters).toUpperCase().trim();
      const numbers = dto.plateNumbers ?? current.plateNumbers;
      data.plateLetters = letters;
      data.plateNumbers = numbers.trim();
      data.plateNormalized = normalizePlate(letters, numbers);
    }
    if (dto.vehicleType !== undefined) data.vehicleType = dto.vehicleType;
    if (dto.modelYear !== undefined) data.modelYear = dto.modelYear;
    if (dto.notes !== undefined) data.notes = dto.notes;
    if (dto.status !== undefined) data.status = dto.status;

    try {
      return await this.prisma.vehicle.update({ where: { id }, data });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          ErrorCode.CONFLICT,
          'A vehicle with the same plate already exists',
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }

  async deactivate(id: string, companyId: string): Promise<{ id: string; status: VehicleStatus }> {
    await this.findOne(id, companyId);
    const vehicle = await this.prisma.vehicle.update({
      where: { id },
      data: { status: VehicleStatus.INACTIVE },
    });
    return { id: vehicle.id, status: vehicle.status };
  }
}
