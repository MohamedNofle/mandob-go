import { Controller, Get, Inject, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';
import { DeliveriesService } from './deliveries.service';

@ApiTags('Mobile')
@ApiBearerAuth()
@Controller('mobile')
export class MobileController {
  constructor(@Inject(DeliveriesService) private readonly deliveriesService: DeliveriesService) {}

  @Get('my-trips')
  @RequirePermissions('trips.read_assigned')
  @ApiOperation({ summary: 'List trips assigned to the current representative' })
  myTrips(@CurrentUser() user: AuthenticatedUser) {
    return this.deliveriesService.myTrips(user.id, user.companyId);
  }

  @Get('my-orders')
  @RequirePermissions('orders.read_assigned')
  @ApiOperation({ summary: 'List orders assigned to the current representative' })
  myOrders(@CurrentUser() user: AuthenticatedUser, @Query() page: PaginationQueryDto) {
    return this.deliveriesService.myOrders(
      user.id,
      { page: page.page, limit: page.limit },
      user.companyId,
    );
  }

  @Get('orders/:id')
  @RequirePermissions('orders.read_assigned')
  @ApiOperation({ summary: 'Get an assigned order with events and documents' })
  myOrder(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.deliveriesService.myOrder(user.id, id, user.companyId);
  }
}
