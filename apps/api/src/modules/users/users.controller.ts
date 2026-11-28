import { Body, Controller, Get, Inject, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';
import { CreateUserDto } from './dto/user.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(@Inject(UsersService) private readonly usersService: UsersService) {}

  @Post()
  @RequirePermissions('users.write')
  @ApiOperation({ summary: 'Create a user account' })
  create(@Body() dto: CreateUserDto, @CurrentUser() user: AuthenticatedUser) {
    return this.usersService.create(dto, user.companyId, user.permissions);
  }

  @Get()
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'List user accounts' })
  findAll(@Query() page: PaginationQueryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.usersService.findAll({ page: page.page, limit: page.limit }, user.companyId);
  }
}
