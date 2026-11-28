import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import {
  ArchiveOrderDto,
  ChangeOrderStatusDto,
  CreateOrderDto,
  OrderQueryDto,
  UpdateOrderDto,
} from './dto/order.dto';
import { OrdersService } from './orders.service';

@ApiTags('Orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @RequirePermissions('orders.write')
  @ApiOperation({ summary: 'Create an order' })
  create(@Body() dto: CreateOrderDto, @CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.create(dto, user.id, user.companyId);
  }

  @Get()
  @RequirePermissions('orders.read')
  @ApiOperation({ summary: 'List orders with pagination and filters' })
  findAll(@Query() query: OrderQueryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.findAll(
      {
        page: query.page,
        limit: query.limit,
        status: query.status,
        search: query.search,
      },
      user.companyId,
    );
  }

  @Get(':id')
  @RequirePermissions('orders.read')
  @ApiOperation({ summary: 'Get an order by id' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.findOne(id, user.companyId);
  }

  @Get(':id/events')
  @RequirePermissions('orders.read')
  @ApiOperation({ summary: 'List order status history events' })
  listEvents(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.ordersService.listEvents(id, user.companyId);
  }

  @Patch(':id')
  @RequirePermissions('orders.write')
  @ApiOperation({ summary: 'Update an order (optimistic locking via version)' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrderDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordersService.update(id, dto, user.id, user.companyId);
  }

  @Post(':id/status')
  @RequirePermissions('orders.write')
  @ApiOperation({ summary: 'Change order status with transition validation' })
  changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeOrderStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordersService.changeStatus(id, dto, user.id, user.companyId);
  }

  @Post(':id/archive')
  @RequirePermissions('orders.archive')
  @ApiOperation({ summary: 'Archive an order (soft)' })
  archive(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ArchiveOrderDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordersService.archive(id, dto, user.id, user.companyId);
  }
}
