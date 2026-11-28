import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CreateVehicleDto, UpdateVehicleDto, VehicleQueryDto } from './dto/vehicle.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { VehiclesService } from './vehicles.service';

@ApiTags('Fleet')
@ApiBearerAuth()
@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Post()
  @RequirePermissions('vehicles.write')
  @ApiOperation({ summary: 'Register a new vehicle' })
  create(@Body() dto: CreateVehicleDto, @CurrentUser() user: AuthenticatedUser) {
    return this.vehiclesService.create(dto, user.companyId);
  }

  @Get()
  @RequirePermissions('vehicles.read')
  @ApiOperation({ summary: 'List vehicles with pagination and filtering' })
  findAll(@Query() query: VehicleQueryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.vehiclesService.findAll(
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
  @RequirePermissions('vehicles.read')
  @ApiOperation({ summary: 'Get a vehicle by id' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.vehiclesService.findOne(id, user.companyId);
  }

  @Patch(':id')
  @RequirePermissions('vehicles.write')
  @ApiOperation({ summary: 'Update a vehicle' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.vehiclesService.update(id, dto, user.companyId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('vehicles.write')
  @ApiOperation({ summary: 'Deactivate a vehicle (soft, sets status INACTIVE)' })
  deactivate(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.vehiclesService.deactivate(id, user.companyId);
  }
}
