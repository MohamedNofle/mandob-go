import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { StatusQueryDto } from '../../common/dto/pagination.dto';
import { CreateRepresentativeDto, UpdateRepresentativeDto } from './dto/workforce.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { RepresentativesService } from './representatives.service';

@ApiTags('Workforce')
@ApiBearerAuth()
@Controller('representatives')
export class RepresentativesController {
  constructor(private readonly representativesService: RepresentativesService) {}

  @Post()
  @RequirePermissions('workforce.write')
  @ApiOperation({ summary: 'Create a representative linked to a user account' })
  create(@Body() dto: CreateRepresentativeDto, @CurrentUser() user: AuthenticatedUser) {
    return this.representativesService.create(dto, user.companyId);
  }

  @Get()
  @RequirePermissions('workforce.read')
  @ApiOperation({ summary: 'List representatives with pagination' })
  findAll(@Query() query: StatusQueryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.representativesService.findAll(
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
  @ApiOperation({ summary: 'Get a representative by id' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.representativesService.findOne(id, user.companyId);
  }

  @Patch(':id')
  @RequirePermissions('workforce.write')
  @ApiOperation({ summary: 'Update a representative' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRepresentativeDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.representativesService.update(id, dto, user.companyId);
  }
}
