import { Body, Controller, Get, Inject, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';
import { RecordDeliveryEventDto } from './dto/delivery.dto';
import { DeliveriesService } from './deliveries.service';

@ApiTags('Deliveries')
@ApiBearerAuth()
@Controller('deliveries')
export class DeliveriesController {
  constructor(@Inject(DeliveriesService) private readonly deliveriesService: DeliveriesService) {}

  @Post('events')
  @RequirePermissions('deliveries.update')
  @ApiOperation({ summary: 'Record an offline-first delivery event (idempotent)' })
  record(@Body() dto: RecordDeliveryEventDto, @CurrentUser() user: AuthenticatedUser) {
    return this.deliveriesService.record(
      dto,
      { id: user.id, roleCode: user.roleCode, companyId: user.companyId },
      user.deviceId,
    );
  }

  @Get('orders/:orderId/events')
  @RequirePermissions('orders.read')
  @ApiOperation({ summary: 'List delivery events for an order' })
  listByOrder(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Query() page: PaginationQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.deliveriesService.listByOrder(
      orderId,
      { page: page.page, limit: page.limit },
      { id: user.id, roleCode: user.roleCode, companyId: user.companyId },
    );
  }
}
