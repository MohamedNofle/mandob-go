import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ReportsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async summary(companyId: string) {
    const [
      ordersByStatus,
      tripsByStatus,
      totalOrders,
      activeTrips,
      totalDeliveries,
      activeDevices,
    ] = await this.prisma.$transaction([
      this.prisma.order.groupBy({
        by: ['status'],
        where: { companyId },
        _count: true,
        orderBy: { status: 'asc' },
      }),
      this.prisma.trip.groupBy({
        by: ['status'],
        where: { companyId },
        _count: true,
        orderBy: { status: 'asc' },
      }),
      this.prisma.order.count({ where: { companyId } }),
      this.prisma.trip.count({ where: { companyId, status: 'ACTIVE' } }),
      this.prisma.deliveryEvent.count({ where: { companyId } }),
      this.prisma.device.count({ where: { companyId, status: 'ACTIVE' } }),
    ]);

    return {
      totals: {
        orders: totalOrders,
        activeTrips,
        deliveries: totalDeliveries,
        activeDevices,
      },
      ordersByStatus: ordersByStatus.map((r) => ({
        status: r.status,
        count: r._count,
      })),
      tripsByStatus: tripsByStatus.map((r) => ({
        status: r.status,
        count: r._count,
      })),
    };
  }
}
