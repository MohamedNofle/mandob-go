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
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { CompaniesService } from './companies.service';
import { CompanyQueryDto, CreateCompanyDto, UpdateCompanyDto } from './dto/company.dto';

@ApiTags('Companies')
@ApiBearerAuth()
@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Post()
  @RequirePermissions('companies.manage')
  @ApiOperation({ summary: 'Create a company (system administrator only)' })
  create(@Body() dto: CreateCompanyDto, @CurrentUser() user: AuthenticatedUser) {
    return this.companiesService.create(dto, { id: user.id, companyId: user.companyId });
  }

  @Get()
  @RequirePermissions('companies.manage')
  @ApiOperation({ summary: 'List companies' })
  findAll(@Query() query: CompanyQueryDto) {
    const page = Number(query.page) > 0 ? Number(query.page) : 1;
    const limit = Number(query.limit) > 0 ? Math.min(Number(query.limit), 100) : 20;
    return this.companiesService.findAll({ page, limit, search: query.search });
  }

  @Get(':id')
  @RequirePermissions('companies.manage')
  @ApiOperation({ summary: 'Get a company by id' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.companiesService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions('companies.manage')
  @ApiOperation({ summary: 'Update a company' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCompanyDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.companiesService.update(id, dto, { id: user.id, companyId: user.companyId });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('companies.manage')
  @ApiOperation({ summary: 'Deactivate a company (soft)' })
  deactivate(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.companiesService.deactivate(id, { id: user.id, companyId: user.companyId });
  }
}
