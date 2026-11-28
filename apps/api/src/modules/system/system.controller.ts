import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsObject } from 'class-validator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { SystemService } from './system.service';

class UpdateSettingDto {
  @ApiProperty({ type: 'object', additionalProperties: true })
  @IsObject()
  value: Record<string, unknown>;
}

@ApiTags('System')
@ApiBearerAuth()
@Controller('system/settings')
export class SystemController {
  constructor(private readonly systemService: SystemService) {}

  @Get()
  @RequirePermissions('system.manage')
  @ApiOperation({ summary: 'List system settings' })
  findAll() {
    return this.systemService.findAll();
  }

  @Get(':key')
  @RequirePermissions('system.manage')
  @ApiOperation({ summary: 'Get a system setting by key' })
  get(@Param('key') key: string) {
    return this.systemService.get(key);
  }

  @Put(':key')
  @RequirePermissions('system.manage')
  @ApiOperation({ summary: 'Upsert a system setting' })
  update(
    @Param('key') key: string,
    @Body() dto: UpdateSettingDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.systemService.update(key, dto.value, user.id);
  }
}
