import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { Order, OrderStatus, Prisma } from '@prisma/client';
import { AppException, ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { buildPaginationMeta } from '../../common/dto/pagination.dto';
import { ChangeOrderStatusDto, CreateOrderDto, UpdateOrderDto } from './dto/order.dto';

export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING]: [OrderStatus.IN_PROGRESS, OrderStatus.REJECTED, OrderStatus.POSTPONED],
  [OrderStatus.IN_PROGRESS]: [OrderStatus.DELIVERED, OrderStatus.REJECTED, OrderStatus.POSTPONED],
  [OrderStatus.POSTPONED]: [OrderStatus.IN_PROGRESS, OrderStatus.REJECTED],
  [OrderStatus.DELIVERED]: [OrderStatus.RETURNED],
  [OrderStatus.REJECTED]: [],
  [OrderStatus.RETURNED]: [],
};

@Injectable()
export class OrdersService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async create(dto: CreateOrderDto, actorId: string, companyId: string): Promise<Order> {
    try {
      return await this.prisma.order.create({
        data: {
          companyId,
          orderNumber: dto.orderNumber,
          customerName: dto.customerName,
          customerPhone: dto.customerPhone,
          address: dto.address,
          notes: dto.notes ?? null,
          extraFields: (dto.extraFields as Prisma.InputJsonValue) ?? undefined,
          createdById: actorId,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          ErrorCode.CONFLICT,
          'An order with the same order number already exists',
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
      status?: OrderStatus;
      search?: string;
    },
    companyId: string,
  ) {
    const where: Prisma.OrderWhereInput = { companyId };
    if (query.status) where.status = query.status;
    if (query.search) {
      const term = query.search.trim();
      where.OR = [
        { orderNumber: { contains: term, mode: 'insensitive' } },
        { customerPhone: { contains: term } },
        { customerName: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
  }

  async findOne(id: string, companyId: string): Promise<Order> {
    const order = await this.prisma.order.findFirst({ where: { id, companyId } });
    if (!order) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Order not found', HttpStatus.NOT_FOUND);
    }
    return order;
  }

  async update(
    id: string,
    dto: UpdateOrderDto,
    actorId: string,
    companyId: string,
  ): Promise<Order> {
    const current = await this.findOne(id, companyId);
    this.assertVersion(current.version, dto.version);

    const data: Prisma.OrderUpdateInput = {
      version: { increment: 1 },
    };
    if (dto.customerName !== undefined) data.customerName = dto.customerName;
    if (dto.customerPhone !== undefined) data.customerPhone = dto.customerPhone;
    if (dto.address !== undefined) data.address = dto.address;
    if (dto.notes !== undefined) data.notes = dto.notes;
    if (dto.extraFields !== undefined) {
      data.extraFields = dto.extraFields as Prisma.InputJsonValue;
    }

    return this.prisma.runInTransaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: { id, companyId, version: current.version },
        data,
      });
      if (updated.count !== 1) {
        throw new AppException(
          ErrorCode.ORDER_VERSION_CONFLICT,
          'Order was modified by someone else; reload and retry',
          HttpStatus.CONFLICT,
        );
      }
      await tx.orderEvent.create({
        data: {
          orderId: id,
          actorId,
          fromStatus: current.status,
          toStatus: current.status,
          reasonCode: 'UPDATED',
        },
      });
      return tx.order.findFirstOrThrow({ where: { id, companyId } });
    });
  }

  async changeStatus(
    id: string,
    dto: ChangeOrderStatusDto,
    actorId: string,
    companyId: string,
  ): Promise<Order> {
    const current = await this.findOne(id, companyId);
    this.assertVersion(current.version, dto.version);

    const allowed = ORDER_STATUS_TRANSITIONS[current.status] ?? [];
    if (!allowed.includes(dto.status)) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        `Invalid status transition from ${current.status} to ${dto.status}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    return this.prisma.runInTransaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: { id, companyId, version: current.version },
        data: { status: dto.status, version: { increment: 1 } },
      });
      if (updated.count !== 1) {
        throw new AppException(
          ErrorCode.ORDER_VERSION_CONFLICT,
          'Order was modified by someone else; reload and retry',
          HttpStatus.CONFLICT,
        );
      }
      await tx.orderEvent.create({
        data: {
          orderId: id,
          actorId,
          fromStatus: current.status,
          toStatus: dto.status,
          reasonCode: dto.reasonCode ?? null,
          reasonNotes: dto.reasonNotes ?? null,
        },
      });
      return tx.order.findFirstOrThrow({ where: { id, companyId } });
    });
  }

  async archive(
    id: string,
    dto: { version: number },
    actorId: string,
    companyId: string,
  ): Promise<Order> {
    const current = await this.findOne(id, companyId);
    this.assertVersion(current.version, dto.version);

    return this.prisma.runInTransaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: { id, companyId, version: current.version },
        data: { isArchived: true, archivedAt: new Date(), version: { increment: 1 } },
      });
      if (updated.count !== 1) {
        throw new AppException(
          ErrorCode.ORDER_VERSION_CONFLICT,
          'Order was modified by someone else; reload and retry',
          HttpStatus.CONFLICT,
        );
      }
      await tx.orderEvent.create({
        data: {
          orderId: id,
          actorId,
          fromStatus: current.status,
          toStatus: current.status,
          reasonCode: 'ARCHIVED',
        },
      });
      return tx.order.findFirstOrThrow({ where: { id, companyId } });
    });
  }

  async listEvents(id: string, companyId: string) {
    await this.findOne(id, companyId);
    return this.prisma.orderEvent.findMany({
      where: { orderId: id },
      orderBy: { createdAt: 'asc' },
    });
  }

  private assertVersion(actual: bigint, expected: number): void {
    if (actual !== BigInt(expected)) {
      throw new AppException(
        ErrorCode.ORDER_VERSION_CONFLICT,
        'Order version conflict; reload and retry',
        HttpStatus.CONFLICT,
      );
    }
  }
}
