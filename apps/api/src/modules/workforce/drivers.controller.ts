import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { StatusQueryDto } from '../../common/dto/pagination.dto';
import { CreateDriverDto, UpdateDriverDto } from './dto/workforce.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { DriversService } from './drivers.service';

@ApiTags('Workforce')
@ApiBearerAuth()
@Controller('drivers')
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

  @Post()
  @RequirePermissions('workforce.write')
  @ApiOperation({ summary: 'Create a driver' })
  create(@Body() dto: CreateDriverDto, @CurrentUser() user: AuthenticatedUser) {
    return this.driversService.create(dto, user.companyId);
  }

  @Get()
  @RequirePermissions('workforce.read')
  @ApiOperation({ summary: 'List drivers with pagination' })
  findAll(@Query() query: StatusQueryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.driversService.findAll(
      {
        page: query.page,
        limit: query.limit,
        status: query.status,
      },
      user.companyId,
    );
  }

  @Get(':id')
  @RequirePermissions('workforce.read')
  @ApiOperation({ summary: 'Get a driver by id' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.driversService.findOne(id, user.companyId);
  }

  @Patch(':id')
  @RequirePermissions('workforce.write')
  @ApiOperation({ summary: 'Update a driver' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDriverDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.driversService.update(id, dto, user.companyId);
  }
}
