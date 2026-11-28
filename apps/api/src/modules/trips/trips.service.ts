import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { Prisma, Trip, TripStatus } from '@prisma/client';
import { AppException, ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { buildPaginationMeta } from '../../common/dto/pagination.dto';
import { AddTripOrderDto, ChangeTripStatusDto, CreateTripDto } from './dto/trip.dto';

export const TRIP_STATUS_TRANSITIONS: Record<TripStatus, TripStatus[]> = {
  [TripStatus.DRAFT]: [TripStatus.PLANNED, TripStatus.CANCELLED],
  [TripStatus.PLANNED]: [TripStatus.ACTIVE, TripStatus.CANCELLED],
  [TripStatus.ACTIVE]: [TripStatus.REVIEW, TripStatus.CANCELLED],
  [TripStatus.REVIEW]: [TripStatus.CLOSED, TripStatus.ACTIVE],
  [TripStatus.CLOSED]: [],
  [TripStatus.CANCELLED]: [],
};

@Injectable()
export class TripsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async create(dto: CreateTripDto, actorId: string, companyId: string): Promise<Trip> {
    await this.assertReferences(dto.representativeId, dto.driverId, dto.vehicleId, companyId);
    try {
      return await this.prisma.trip.create({
        data: {
          companyId,
          tripNumber: dto.tripNumber,
          representativeId: dto.representativeId,
          driverId: dto.driverId,
          vehicleId: dto.vehicleId,
          plannedStartAt: dto.plannedStartAt ? new Date(dto.plannedStartAt) : null,
          notes: dto.notes ?? null,
          createdById: actorId,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          ErrorCode.CONFLICT,
          'A trip with the same trip number already exists',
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
      status?: TripStatus;
      representativeId?: string;
    },
    companyId: string,
  ) {
    const where: Prisma.TripWhereInput = { companyId };
    if (query.status) where.status = query.status;
    if (query.representativeId) where.representativeId = query.representativeId;

    const [total, items] = await this.prisma.$transaction([
      this.prisma.trip.count({ where }),
      this.prisma.trip.findMany({
        where,
        include: { representative: true, driver: true, vehicle: true },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
  }

  async findOne(id: string, companyId: string): Promise<Trip> {
    const trip = await this.prisma.trip.findFirst({ where: { id, companyId } });
    if (!trip) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Trip not found', HttpStatus.NOT_FOUND);
    }
    return trip;
  }

  async addOrder(
    tripId: string,
    dto: AddTripOrderDto,
    companyId: string,
  ): Promise<{ tripOrderId: string }> {
    await this.findOne(tripId, companyId);
    const order = await this.prisma.order.findFirst({
      where: { id: dto.orderId, companyId },
      select: { id: true },
    });
    if (!order) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Order not found', HttpStatus.NOT_FOUND);
    }

    return this.prisma.runInTransaction(async (tx) => {
      // BR-003: an order may be active in at most one trip.
      const activeElsewhere = await tx.tripOrder.findFirst({
        where: { orderId: dto.orderId, isActive: true, tripId: { not: tripId } },
        select: { id: true },
      });
      if (activeElsewhere) {
        throw new AppException(
          ErrorCode.CONFLICT,
          'Order is already assigned to another active trip',
          HttpStatus.CONFLICT,
        );
      }

      let sequenceOrder = dto.sequenceOrder;
      if (sequenceOrder === undefined) {
        const last = await tx.tripOrder.findFirst({
          where: { tripId },
          orderBy: { sequenceOrder: 'desc' },
          select: { sequenceOrder: true },
        });
        sequenceOrder = (last?.sequenceOrder ?? 0) + 1;
      }

      try {
        const created = await tx.tripOrder.create({
          data: { tripId, orderId: dto.orderId, sequenceOrder },
        });
        return { tripOrderId: created.id };
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw new AppException(
            ErrorCode.CONFLICT,
            'Order is already part of this trip',
            HttpStatus.CONFLICT,
          );
        }
        throw error;
      }
    });
  }

  async removeOrder(
    tripId: string,
    orderId: string,
    companyId: string,
  ): Promise<{ removed: true }> {
    await this.findOne(tripId, companyId);
    const result = await this.prisma.tripOrder.updateMany({
      where: { tripId, orderId, isActive: true, trip: { companyId } },
      data: { isActive: false, removedAt: new Date() },
    });
    if (result.count !== 1) {
      throw new AppException(
        ErrorCode.NOT_FOUND,
        'Active trip order not found',
        HttpStatus.NOT_FOUND,
      );
    }
    return { removed: true };
  }

  async listOrders(tripId: string, companyId: string) {
    await this.findOne(tripId, companyId);
    return this.prisma.tripOrder.findMany({
      where: { tripId, isActive: true },
      include: { order: true },
      orderBy: { sequenceOrder: 'asc' },
    });
  }

  async changeStatus(id: string, dto: ChangeTripStatusDto, companyId: string): Promise<Trip> {
    const current = await this.findOne(id, companyId);
    const allowed = TRIP_STATUS_TRANSITIONS[current.status] ?? [];
    if (!allowed.includes(dto.status)) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        `Invalid trip transition from ${current.status} to ${dto.status}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    const now = new Date();
    const data: Prisma.TripUpdateInput = { status: dto.status };
    if (dto.status === TripStatus.ACTIVE) data.startedAt = now;
    if (dto.status === TripStatus.CLOSED) data.closedAt = now;
    if (dto.status === TripStatus.CANCELLED) data.cancelledAt = now;
    if (dto.closeExceptionReason !== undefined) {
      data.closeExceptionReason = dto.closeExceptionReason;
    }

    return this.prisma.trip.update({ where: { id: current.id }, data });
  }

  private async assertReferences(
    representativeId: string,
    driverId: string,
    vehicleId: string,
    companyId: string,
  ): Promise<void> {
    const [rep, driver, vehicle] = await this.prisma.$transaction([
      this.prisma.representative.findFirst({
        where: { id: representativeId, companyId },
        select: { id: true },
      }),
      this.prisma.driver.findFirst({ where: { id: driverId, companyId }, select: { id: true } }),
      this.prisma.vehicle.findFirst({ where: { id: vehicleId, companyId }, select: { id: true } }),
    ]);
    if (!rep || !driver || !vehicle) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        'Representative, driver, or vehicle not found',
        HttpStatus.BAD_REQUEST,
      );
    }
  }
}
