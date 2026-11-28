import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';
import { AppException, ErrorCode } from '../../common/errors/error-codes';
import { PushSyncOperationDto } from './dto/sync.dto';
import { SyncService } from './sync.service';

@ApiTags('Sync')
@ApiBearerAuth()
@Controller('sync')
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Post('operations')
  @RequirePermissions('sync.execute')
  @ApiOperation({ summary: 'Push an offline sync operation (idempotent)' })
  push(@Body() dto: PushSyncOperationDto, @CurrentUser() user: AuthenticatedUser) {
    const deviceId = user.deviceId;
    if (!deviceId) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        'Device-bound session required for sync',
        HttpStatus.BAD_REQUEST,
      );
    }
    return this.syncService.push(dto, user.id, deviceId, user.companyId);
  }

  @Get('devices/:deviceId/operations')
  @RequirePermissions('sync.execute')
  @ApiOperation({ summary: 'List sync operations of a device' })
  listByDevice(
    @Param('deviceId', ParseUUIDPipe) deviceId: string,
    @Query() page: PaginationQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.syncService.listByDevice(
      deviceId,
      { page: page.page, limit: page.limit },
      user.companyId,
    );
  }
}
