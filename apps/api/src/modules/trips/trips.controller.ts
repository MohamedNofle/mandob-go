import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { AddTripOrderDto, ChangeTripStatusDto, CreateTripDto, TripQueryDto } from './dto/trip.dto';
import { TripsService } from './trips.service';

@ApiTags('Trips')
@ApiBearerAuth()
@Controller('trips')
export class TripsController {
  constructor(private readonly tripsService: TripsService) {}

  @Post()
  @RequirePermissions('trips.write')
  @ApiOperation({ summary: 'Create a trip (DRAFT)' })
  create(@Body() dto: CreateTripDto, @CurrentUser() user: AuthenticatedUser) {
    return this.tripsService.create(dto, user.id, user.companyId);
  }

  @Get()
  @RequirePermissions('trips.read')
  @ApiOperation({ summary: 'List trips with pagination and filters' })
  findAll(@Query() query: TripQueryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.tripsService.findAll(
      {
        page: query.page,
        limit: query.limit,
        status: query.status,
        representativeId: query.representativeId,
      },
      user.companyId,
    );
  }

  @Get(':id')
  @RequirePermissions('trips.read')
  @ApiOperation({ summary: 'Get a trip by id' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.tripsService.findOne(id, user.companyId);
  }

  @Get(':id/orders')
  @RequirePermissions('trips.read')
  @ApiOperation({ summary: 'List active orders of a trip in sequence' })
  listOrders(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.tripsService.listOrders(id, user.companyId);
  }

  @Post(':id/orders')
  @RequirePermissions('trips.write')
  @ApiOperation({ summary: 'Assign an order to a trip (BR-003 enforced)' })
  addOrder(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddTripOrderDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tripsService.addOrder(id, dto, user.companyId);
  }

  @Delete(':id/orders/:orderId')
  @RequirePermissions('trips.write')
  @ApiOperation({ summary: 'Remove an order from a trip' })
  removeOrder(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tripsService.removeOrder(id, orderId, user.companyId);
  }

  @Post(':id/status')
  @RequirePermissions('trips.write')
  @ApiOperation({ summary: 'Change trip status with transition validation' })
  changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeTripStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tripsService.changeStatus(id, dto, user.companyId);
  }
}
