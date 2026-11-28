import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { Message, Prisma } from '@prisma/client';
import { AppException, ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { buildPaginationMeta } from '../../common/dto/pagination.dto';
import { SendMessageDto } from './dto/message.dto';

interface Actor {
  id: string;
  roleCode: string;
  companyId: string;
}

@Injectable()
export class MessagesService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  private async assertAssigned(orderId: string, actor: Actor): Promise<void> {
    if (actor.roleCode !== 'DELIVERY_REP') return;
    const assignment = await this.prisma.tripOrder.findFirst({
      where: {
        orderId,
        isActive: true,
        trip: { companyId: actor.companyId, representative: { userId: actor.id } },
      },
      select: { id: true },
    });
    if (!assignment) {
      throw new AppException(
        ErrorCode.FORBIDDEN,
        'Order is not assigned to this representative',
        HttpStatus.FORBIDDEN,
      );
    }
  }

  async send(dto: SendMessageDto, actor: Actor): Promise<Message> {
    await this.assertAssigned(dto.orderId, actor);
    const order = await this.prisma.order.findFirst({
      where: { id: dto.orderId, companyId: actor.companyId },
      select: { id: true },
    });
    if (!order) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Order not found', HttpStatus.NOT_FOUND);
    }

    const existing = await this.prisma.message.findFirst({
      where: { idempotencyKey: dto.idempotencyKey, companyId: actor.companyId },
    });
    if (existing) return existing;

    if (dto.messageType !== 'TEXT' && !dto.content && !dto.attachmentIds?.length) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        'Non-text message requires content or attachments',
        HttpStatus.BAD_REQUEST,
      );
    }

    try {
      return await this.prisma.runInTransaction(async (tx) => {
        const message = await tx.message.create({
          data: {
            companyId: actor.companyId,
            orderId: dto.orderId,
            senderId: actor.id,
            messageType: dto.messageType,
            content: dto.content ?? null,
            clientCreatedAt: new Date(dto.clientCreatedAt),
            idempotencyKey: dto.idempotencyKey,
          },
        });

        if (dto.attachmentIds && dto.attachmentIds.length > 0) {
          for (const documentId of dto.attachmentIds) {
            await tx.messageAttachment.create({
              data: { messageId: message.id, documentId },
            });
          }
        }
        return message;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const raced = await this.prisma.message.findFirst({
          where: { idempotencyKey: dto.idempotencyKey, companyId: actor.companyId },
        });
        if (raced) return raced;
      }
      throw error;
    }
  }

  async listByOrder(orderId: string, query: { page: number; limit: number }, actor: Actor) {
    await this.assertAssigned(orderId, actor);
    const [total, items] = await this.prisma.$transaction([
      this.prisma.message.count({ where: { orderId, companyId: actor.companyId } }),
      this.prisma.message.findMany({
        where: { orderId, companyId: actor.companyId },
        include: { attachments: true },
        orderBy: { serverCreatedAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);
    return { items, pagination: buildPaginationMeta(query.page, query.limit, total) };
  }

  async markRead(orderId: string, actor: Actor): Promise<{ updated: number }> {
    await this.assertAssigned(orderId, actor);
    const result = await this.prisma.message.updateMany({
      where: { orderId, companyId: actor.companyId, isRead: false, senderId: { not: actor.id } },
      data: { isRead: true, readAt: new Date() },
    });
    return { updated: result.count };
  }
}
