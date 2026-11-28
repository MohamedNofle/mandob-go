import { ExecutionContext, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { DeviceStatus, UserStatus } from '@prisma/client';
import { Request } from 'express';
import { AppException, ErrorCode } from '../../../common/errors/error-codes';
import { loadAuthConfig } from '../../../config/auth.config';
import { PrismaService } from '../../../database/prisma.service';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { AuthenticatedUser, JwtAccessPayload } from '../interfaces/authenticated-user.interface';

@Injectable()
export class JwtAuthGuard {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(JwtService) private readonly jwtService: JwtService,
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const token = this.extractBearerToken(request);
    if (!token) {
      throw new AppException(
        ErrorCode.UNAUTHORIZED,
        'Missing authentication token',
        HttpStatus.UNAUTHORIZED,
      );
    }

    let payload: JwtAccessPayload;
    try {
      const config = loadAuthConfig();
      payload = await this.jwtService.verifyAsync<JwtAccessPayload>(token, {
        secret: config.jwtAccessSecret,
      });
    } catch {
      throw new AppException(
        ErrorCode.UNAUTHORIZED,
        'Invalid or expired access token',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const session = await this.prisma.session.findUnique({
      where: { id: payload.sessionId },
      include: {
        device: true,
        user: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    if (!session || session.revokedAt !== null || session.expiresAt < new Date()) {
      throw new AppException(
        ErrorCode.UNAUTHORIZED,
        'Session has been revoked or expired',
        HttpStatus.UNAUTHORIZED,
      );
    }

    if (session.user.status !== UserStatus.ACTIVE) {
      throw new AppException(
        ErrorCode.FORBIDDEN,
        'User account is not active',
        HttpStatus.FORBIDDEN,
      );
    }

    if (payload.companyId !== session.user.companyId) {
      throw new AppException(
        ErrorCode.UNAUTHORIZED,
        'Token company does not match session',
        HttpStatus.UNAUTHORIZED,
      );
    }

    if (session.device && session.device.status !== DeviceStatus.ACTIVE) {
      throw new AppException(ErrorCode.FORBIDDEN, 'Device has been revoked', HttpStatus.FORBIDDEN);
    }

    request.user = {
      id: session.user.id,
      companyId: session.user.companyId,
      username: session.user.username,
      name: session.user.name,
      roleCode: session.user.role.code,
      permissions: session.user.role.rolePermissions.map((rp) => rp.permission.code),
      sessionId: session.id,
      deviceId: session.deviceId,
    };

    return true;
  }

  private extractBearerToken(request: Request): string | null {
    const authHeader = request.header('authorization');
    if (!authHeader) return null;
    const [scheme, token] = authHeader.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) return null;
    return token;
  }
}
