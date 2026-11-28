import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { Prisma, UserStatus } from '@prisma/client';
import { AppException, ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { buildPaginationMeta } from '../../common/dto/pagination.dto';
import { PasswordService } from '../auth/services/password.service';
import { CreateUserDto } from './dto/user.dto';

const PUBLIC_SELECT = {
  id: true,
  name: true,
  phone: true,
  username: true,
  status: true,
  roleId: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(PasswordService) private readonly passwordService: PasswordService,
  ) {}

  async create(dto: CreateUserDto, companyId: string, actorPermissions: string[]) {
    const role = await this.prisma.role.findUnique({
      where: { code: dto.roleCode },
      include: { rolePermissions: { include: { permission: true } } },
    });
    if (!role) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        `Unknown role code: ${dto.roleCode}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    // Prevent privilege escalation: the actor may only assign roles whose
    // permissions are a subset of their own.
    const rolePermissions = role.rolePermissions.map((rp) => rp.permission.code);
    const escalated = rolePermissions.filter((perm) => !actorPermissions.includes(perm));
    if (escalated.length > 0) {
      throw new AppException(
        ErrorCode.FORBIDDEN,
        'You cannot assign a role with permissions you do not have',
        HttpStatus.FORBIDDEN,
      );
    }

    const existing = await this.prisma.user.findFirst({
      where: { companyId, OR: [{ username: dto.username }, { phone: dto.phone }] },
      select: { id: true },
    });
    if (existing) {
      throw new AppException(
        ErrorCode.CONFLICT,
        'User with the same username or phone already exists',
        HttpStatus.CONFLICT,
      );
    }

    const passwordHash = await this.passwordService.hash(dto.password);
    return this.prisma.user.create({
      data: {
        companyId,
        name: dto.name,
        phone: dto.phone,
        email: dto.email ?? null,
        username: dto.username,
        passwordHash,
        roleId: role.id,
        status: UserStatus.ACTIVE,
      },
      select: PUBLIC_SELECT,
    });
  }

  async findAll(query: { page: number; limit: number }, companyId: string) {
    const [total, items] = await this.prisma.$transaction([
      this.prisma.user.count({ where: { companyId } }),
      this.prisma.user.findMany({
        where: { companyId },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: PUBLIC_SELECT,
      }),
    ]);
    return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
  }
}
