import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { StatusQueryDto } from '../../common/dto/pagination.dto';
import { CommitImportJobDto, CreateImportJobDto } from './dto/import.dto';
import { ImportsService } from './imports.service';

@ApiTags('Imports')
@ApiBearerAuth()
@Controller('imports')
export class ImportsController {
  constructor(private readonly importsService: ImportsService) {}

  @Post()
  @RequirePermissions('orders.import')
  @ApiOperation({ summary: 'Create an import job (uploaded file metadata)' })
  create(@Body() dto: CreateImportJobDto, @CurrentUser() user: AuthenticatedUser) {
    return this.importsService.create(dto, user.id, user.companyId);
  }

  @Get()
  @RequirePermissions('orders.import')
  @ApiOperation({ summary: 'List import jobs' })
  findAll(@Query() query: StatusQueryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.importsService.findAll(
      {
        page: query.page,
        limit: query.limit,
        status: query.status,
      },
      user.companyId,
    );
  }

  @Get(':id')
  @RequirePermissions('orders.import')
  @ApiOperation({ summary: 'Get an import job by id' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.importsService.findOne(id, user.companyId);
  }

  @Post(':id/commit')
  @RequirePermissions('orders.import')
  @ApiOperation({ summary: 'Commit parsed rows into orders' })
  commit(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CommitImportJobDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.importsService.commit(id, dto, user.id, user.companyId);
  }
}
