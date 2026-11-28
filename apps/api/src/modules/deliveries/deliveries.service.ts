import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AppException, ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { buildPaginationMeta } from '../../common/dto/pagination.dto';
import { RecordDeliveryEventDto } from './dto/delivery.dto';

const CLOCK_SKEW_THRESHOLD_MS = 5 * 60 * 1000;

@Injectable()
export class DeliveriesService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  private async assertAssigned(
    orderId: string,
    actor: { id: string; roleCode: string; companyId: string },
  ) {
    if (actor.roleCode !== 'DELIVERY_REP') return;
    const assignment = await this.prisma.tripOrder.findFirst({
      where: {
        orderId,
        isActive: true,
        trip: { companyId: actor.companyId, representative: { userId: actor.id } },
      },
      select: { id: true },
    });
    if (!assignment) {
      throw new AppException(
        ErrorCode.FORBIDDEN,
        'Order is not assigned to this representative',
        HttpStatus.FORBIDDEN,
      );
    }
  }

  private async resolveRepresentativeId(userId: string, companyId: string): Promise<string> {
    const rep = await this.prisma.representative.findFirst({
      where: { userId, companyId },
      select: { id: true },
    });
    if (!rep) {
      throw new AppException(
        ErrorCode.FORBIDDEN,
        'No representative profile is linked to this account',
        HttpStatus.FORBIDDEN,
      );
    }
    return rep.id;
  }

  async myTrips(userId: string, companyId: string) {
    const representativeId = await this.resolveRepresentativeId(userId, companyId);
    const trips = await this.prisma.trip.findMany({
      where: { representativeId, companyId },
      orderBy: { plannedStartAt: 'asc' },
      include: { _count: { select: { tripOrders: { where: { isActive: true } } } } },
    });
    return trips.map((trip) => ({
      id: trip.id,
      tripNumber: trip.tripNumber,
      status: trip.status,
      plannedStartAt: trip.plannedStartAt,
      startedAt: trip.startedAt,
      closedAt: trip.closedAt,
      activeOrders: trip._count.tripOrders,
    }));
  }

  async myOrders(userId: string, query: { page: number; limit: number }, companyId: string) {
    const representativeId = await this.resolveRepresentativeId(userId, companyId);
    const where: Prisma.TripOrderWhereInput = {
      isActive: true,
      trip: { representativeId, companyId },
    };
    const [total, items] = await this.prisma.$transaction([
      this.prisma.tripOrder.count({ where }),
      this.prisma.tripOrder.findMany({
        where,
        orderBy: { sequenceOrder: 'asc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: { order: true, trip: { select: { id: true, tripNumber: true } } },
      }),
    ]);
    return {
      items: items.map((to) => ({
        tripOrderId: to.id,
        sequenceOrder: to.sequenceOrder,
        tripId: to.trip.id,
        tripNumber: to.trip.tripNumber,
        order: to.order,
      })),
      pagination: buildPaginationMeta(query.page, query.limit, total),
    };
  }

  async myOrder(userId: string, orderId: string, companyId: string) {
    const representativeId = await this.resolveRepresentativeId(userId, companyId);
    const assignment = await this.prisma.tripOrder.findFirst({
      where: { orderId, isActive: true, trip: { representativeId, companyId } },
      include: { order: true, trip: { select: { id: true, tripNumber: true } } },
    });
    if (!assignment) {
      throw new AppException(
        ErrorCode.FORBIDDEN,
        'Order is not assigned to this representative',
        HttpStatus.FORBIDDEN,
      );
    }
    const [events, documents] = await Promise.all([
      this.prisma.deliveryEvent.findMany({
        where: { orderId, companyId },
        orderBy: { serverReceivedAt: 'desc' },
        take: 50,
      }),
      this.prisma.document.findMany({
        where: { orderId, companyId, isDeleted: false },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return {
      order: assignment.order,
      trip: assignment.trip,
      events,
      documents,
    };
  }

  async record(
    dto: RecordDeliveryEventDto,
    actor: { id: string; roleCode: string; companyId: string },
    deviceId?: string | null,
  ) {
    await this.assertAssigned(dto.orderId, actor);
    const order = await this.prisma.order.findFirst({
      where: { id: dto.orderId, companyId: actor.companyId },
      select: { id: true },
    });
    if (!order) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Order not found', HttpStatus.NOT_FOUND);
    }

    const existing = await this.prisma.deliveryEvent.findFirst({
      where: { idempotencyKey: dto.idempotencyKey, companyId: actor.companyId },
    });
    if (existing) {
      return { received: true, duplicate: true, eventId: existing.id };
    }

    const deviceEventAt = new Date(dto.deviceEventAt);
    const now = new Date();
    const isClockSkewed =
      Math.abs(now.getTime() - deviceEventAt.getTime()) > CLOCK_SKEW_THRESHOLD_MS;

    try {
      const event = await this.prisma.deliveryEvent.create({
        data: {
          companyId: actor.companyId,
          orderId: dto.orderId,
          tripId: dto.tripId ?? null,
          actorId: actor.id,
          deviceId: deviceId ?? null,
          eventType: dto.eventType,
          deviceEventAt,
          deviceSequence: BigInt(dto.deviceSequence),
          idempotencyKey: dto.idempotencyKey,
          notes: dto.notes ?? null,
          metadata: (dto.metadata as Prisma.InputJsonValue) ?? undefined,
          isClockSkewed,
        },
      });
      return { received: true, duplicate: false, eventId: event.id, isClockSkewed };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        // Concurrent duplicate: treat as idempotent success.
        const raced = await this.prisma.deliveryEvent.findFirst({
          where: { idempotencyKey: dto.idempotencyKey, companyId: actor.companyId },
          select: { id: true },
        });
        return { received: true, duplicate: true, eventId: raced?.id };
      }
      throw error;
    }
  }

  async listByOrder(
    orderId: string,
    query: { page: number; limit: number },
    actor: { id: string; roleCode: string; companyId: string },
  ) {
    await this.assertAssigned(orderId, actor);
    const [total, items] = await this.prisma.$transaction([
      this.prisma.deliveryEvent.count({ where: { orderId, companyId: actor.companyId } }),
      this.prisma.deliveryEvent.findMany({
        where: { orderId, companyId: actor.companyId },
        orderBy: { serverReceivedAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);
    return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
  }
}
