import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { Company, Prisma } from '@prisma/client';
import { AppException, ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { buildPaginationMeta } from '../../common/dto/pagination.dto';
import { AuditService } from '../audit/audit.service';
import { CreateCompanyDto, UpdateCompanyDto } from './dto/company.dto';

@Injectable()
export class CompaniesService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  async create(dto: CreateCompanyDto, actor: { id: string; companyId: string }): Promise<Company> {
    try {
      const company = await this.prisma.company.create({
        data: { name: dto.name, isActive: dto.isActive ?? true },
      });
      await this.audit.record({
        companyId: actor.companyId,
        actorId: actor.id,
        entityType: 'Company',
        entityId: company.id,
        action: 'CREATE',
        metadata: { name: company.name },
      });
      return company;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          ErrorCode.CONFLICT,
          'A company with the same name already exists',
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }

  async findAll(query: { page: number; limit: number; search?: string }) {
    const where: Prisma.CompanyWhereInput = {};
    if (query.search) {
      where.name = { contains: query.search.trim(), mode: 'insensitive' };
    }
    const [total, items] = await this.prisma.$transaction([
      this.prisma.company.count({ where }),
      this.prisma.company.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);
    return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
  }

  async findOne(id: string): Promise<Company> {
    const company = await this.prisma.company.findUnique({ where: { id } });
    if (!company) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Company not found', HttpStatus.NOT_FOUND);
    }
    return company;
  }

  async update(
    id: string,
    dto: UpdateCompanyDto,
    actor: { id: string; companyId: string },
  ): Promise<Company> {
    const current = await this.findOne(id);
    const data: Prisma.CompanyUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (Object.keys(data).length === 0) return current;

    try {
      const updated = await this.prisma.company.update({ where: { id }, data });
      await this.audit.record({
        companyId: actor.companyId,
        actorId: actor.id,
        entityType: 'Company',
        entityId: id,
        action: 'UPDATE',
        metadata: { name: updated.name, isActive: updated.isActive },
      });
      return updated;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          ErrorCode.CONFLICT,
          'A company with the same name already exists',
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }

  async deactivate(id: string, actor: { id: string; companyId: string }): Promise<Company> {
    if (id === actor.companyId) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        'You cannot deactivate the company you are signed in to',
        HttpStatus.BAD_REQUEST,
      );
    }
    const company = await this.prisma.company.update({
      where: { id },
      data: { isActive: false },
    });
    await this.audit.record({
      companyId: actor.companyId,
      actorId: actor.id,
      entityType: 'Company',
      entityId: id,
      action: 'DEACTIVATE',
      metadata: { name: company.name },
    });
    return company;
  }
}
