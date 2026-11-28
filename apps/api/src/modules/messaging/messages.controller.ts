import { Body, Controller, Get, Inject, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';
import { SendMessageDto } from './dto/message.dto';
import { MessagesService } from './messages.service';

@ApiTags('Messaging')
@ApiBearerAuth()
@Controller('messages')
export class MessagesController {
  constructor(@Inject(MessagesService) private readonly messagesService: MessagesService) {}

  @Post()
  @RequirePermissions('messages.read_write')
  @ApiOperation({ summary: 'Send a message on an order (idempotent)' })
  send(@Body() dto: SendMessageDto, @CurrentUser() user: AuthenticatedUser) {
    return this.messagesService.send(dto, {
      id: user.id,
      roleCode: user.roleCode,
      companyId: user.companyId,
    });
  }

  @Get('orders/:orderId')
  @RequirePermissions('messages.read_write')
  @ApiOperation({ summary: 'List messages of an order' })
  listByOrder(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Query() page: PaginationQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.messagesService.listByOrder(
      orderId,
      { page: page.page, limit: page.limit },
      { id: user.id, roleCode: user.roleCode, companyId: user.companyId },
    );
  }

  @Post('orders/:orderId/read')
  @RequirePermissions('messages.read_write')
  @ApiOperation({ summary: 'Mark all incoming messages of an order as read' })
  markRead(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.messagesService.markRead(orderId, {
      id: user.id,
      roleCode: user.roleCode,
      companyId: user.companyId,
    });
  }
}
