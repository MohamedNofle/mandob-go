import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { DeviceStatus, UserStatus } from '@prisma/client';
import { randomBytes, createHash, randomUUID } from 'node:crypto';
import { AppException, ErrorCode } from '../../common/errors/error-codes';
import { loadAuthConfig } from '../../config/auth.config';
import { PrismaService } from '../../database/prisma.service';
import {
  ActivateDeviceDto,
  IssueActivationCodeDto,
  RevokeDeviceDto,
  RevokeSessionDto,
} from './dto/activate-device.dto';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { PasswordService } from './services/password.service';
import { TokenService } from './services/token.service';
import { SmtpService } from '../../common/services/smtp.service';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { TotpService } from './services/totp.service';

export interface RequestMeta {
  ipAddress?: string;
  userAgent?: string;
}

const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCK_MS = 15 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(PasswordService) private readonly passwordService: PasswordService,
    @Inject(TokenService) private readonly tokenService: TokenService,
    @Inject(SmtpService) private readonly smtp: SmtpService,
    @Inject(TotpService) private readonly totp: TotpService,
  ) {}

  async login(dto: LoginDto, meta: RequestMeta) {
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ username: dto.identifier }, { phone: dto.identifier }],
      },
      include: {
        role: true,
        company: true,
      },
    });

    if (!user || !user.passwordHash) {
      throw new AppException(
        ErrorCode.UNAUTHORIZED,
        'Invalid credentials',
        HttpStatus.UNAUTHORIZED,
      );
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new AppException(
        ErrorCode.FORBIDDEN,
        'Account is temporarily locked due to repeated failed logins',
        423 as HttpStatus,
      );
    }

    const valid = await this.passwordService.verify(user.passwordHash, dto.password);
    if (!valid) {
      const attempts = user.failedLoginAttempts + 1;
      const shouldLock = attempts >= MAX_LOGIN_ATTEMPTS;
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: shouldLock ? 0 : attempts,
          lockedUntil: shouldLock ? new Date(Date.now() + LOGIN_LOCK_MS) : null,
        },
      });
      throw new AppException(
        ErrorCode.UNAUTHORIZED,
        'Invalid credentials',
        HttpStatus.UNAUTHORIZED,
      );
    }

    if (user.failedLoginAttempts > 0 || user.lockedUntil !== null) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: 0, lockedUntil: null },
      });
    }

    if (user.twoFactorEnabled) {
      if (!dto.twoFactorCode || !user.twoFactorSecret) {
        throw new AppException(
          ErrorCode.UNAUTHORIZED,
          'Two-factor code required',
          HttpStatus.UNAUTHORIZED,
        );
      }
      if (!this.totp.verify(user.twoFactorSecret, dto.twoFactorCode)) {
        throw new AppException(
          ErrorCode.UNAUTHORIZED,
          'Invalid two-factor code',
          HttpStatus.UNAUTHORIZED,
        );
      }
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new AppException(
        ErrorCode.FORBIDDEN,
        'User account is not active',
        HttpStatus.FORBIDDEN,
      );
    }

    const tokens = await this.createSessionAndTokens({
      userId: user.id,
      companyId: user.companyId,
      roleCode: user.role.code,
      deviceId: null,
      tokenFamilyId: randomUUID(),
      meta,
    });

    return {
      ...tokens,
      user: {
        id: user.id,
        companyId: user.companyId,
        companyName: user.company.name,
        name: user.name,
        username: user.username,
        roleCode: user.role.code,
      },
    };
  }

  async refresh(dto: RefreshTokenDto, meta: RequestMeta) {
    let payload;
    try {
      payload = await this.tokenService.verifyRefreshToken(dto.refreshToken);
    } catch {
      throw new AppException(
        ErrorCode.UNAUTHORIZED,
        'Invalid or expired refresh token',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const existingSession = await this.prisma.session.findUnique({
      where: { id: payload.sessionId },
      include: {
        user: { include: { role: true } },
        device: true,
      },
    });

    if (!existingSession || existingSession.expiresAt < new Date()) {
      throw new AppException(
        ErrorCode.UNAUTHORIZED,
        'Session expired or not found',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const incomingHash = this.tokenService.hashToken(dto.refreshToken);

    // Refresh token reuse detection: revoke the entire token family immediately.
    if (existingSession.revokedAt !== null || existingSession.refreshTokenHash !== incomingHash) {
      await this.prisma.session.updateMany({
        where: {
          tokenFamilyId: existingSession.tokenFamilyId,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
          revokeReason: 'TOKEN_REUSE_DETECTED',
        },
      });
      throw new AppException(
        ErrorCode.UNAUTHORIZED,
        'Refresh token is no longer valid',
        HttpStatus.UNAUTHORIZED,
      );
    }

    if (existingSession.user.status !== UserStatus.ACTIVE) {
      throw new AppException(
        ErrorCode.FORBIDDEN,
        'User account is not active',
        HttpStatus.FORBIDDEN,
      );
    }

    if (existingSession.device && existingSession.device.status !== DeviceStatus.ACTIVE) {
      throw new AppException(ErrorCode.FORBIDDEN, 'Device has been revoked', HttpStatus.FORBIDDEN);
    }

    const config = loadAuthConfig();
    const newSessionId = randomUUID();
    const newRefreshToken = await this.tokenService.signRefreshToken({
      sub: existingSession.userId,
      sessionId: newSessionId,
      tokenFamilyId: existingSession.tokenFamilyId,
    });
    const newRefreshHash = this.tokenService.hashToken(newRefreshToken);

    await this.prisma.runInTransaction(async (tx) => {
      await tx.session.update({
        where: { id: existingSession.id },
        data: {
          revokedAt: new Date(),
          revokeReason: 'ROTATED',
        },
      });

      await tx.session.create({
        data: {
          id: newSessionId,
          userId: existingSession.userId,
          deviceId: existingSession.deviceId,
          refreshTokenHash: newRefreshHash,
          tokenFamilyId: existingSession.tokenFamilyId,
          expiresAt: new Date(Date.now() + config.jwtRefreshExpiresInMs),
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
      });
    });

    const accessToken = await this.tokenService.signAccessToken({
      sub: existingSession.userId,
      companyId: existingSession.user.companyId,
      sessionId: newSessionId,
      roleCode: existingSession.user.role.code,
      deviceId: existingSession.deviceId,
    });

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  async setupTwoFactor(userId: string, account: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { twoFactorEnabled: true },
    });
    if (!user) {
      throw new AppException(ErrorCode.NOT_FOUND, 'User not found', HttpStatus.NOT_FOUND);
    }
    if (user.twoFactorEnabled) {
      throw new AppException(
        ErrorCode.CONFLICT,
        'Two-factor is already enabled',
        HttpStatus.CONFLICT,
      );
    }
    const secret = this.totp.generateSecret();
    await this.prisma.user.update({
      where: { id: userId },
      data: { twoFactorSecret: secret, twoFactorEnabled: false },
    });
    return { secret, otpauthUrl: this.totp.otpauthUrl(secret, account) };
  }

  async verifyTwoFactor(userId: string, code: string): Promise<{ enabled: true }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { twoFactorSecret: true, twoFactorEnabled: true },
    });
    if (!user?.twoFactorSecret) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        'Two-factor has not been set up',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (!this.totp.verify(user.twoFactorSecret, code)) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        'Invalid two-factor code',
        HttpStatus.BAD_REQUEST,
      );
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { twoFactorEnabled: true },
    });
    return { enabled: true };
  }

  async disableTwoFactor(userId: string, code: string): Promise<{ disabled: true }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { twoFactorSecret: true, twoFactorEnabled: true },
    });
    if (!user?.twoFactorEnabled || !user.twoFactorSecret) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        'Two-factor is not enabled',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (!this.totp.verify(user.twoFactorSecret, code)) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        'Invalid two-factor code',
        HttpStatus.BAD_REQUEST,
      );
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { twoFactorEnabled: false, twoFactorSecret: null },
    });
    return { disabled: true };
  }

  async requestPasswordReset(dto: ForgotPasswordDto): Promise<{ requested: true }> {
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ username: dto.identifier }, { phone: dto.identifier }] },
      select: { id: true, email: true, status: true },
    });

    // Always return the same response to avoid account enumeration.
    if (!user || user.status !== UserStatus.ACTIVE || !user.email) {
      return { requested: true };
    }

    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    const appUrl = process.env.APP_URL ?? 'http://localhost:5173';
    await this.smtp.send({
      to: user.email,
      subject: 'Mandob GO — password reset',
      text: `Use the link below to reset your password (valid for 1 hour):\n${appUrl}/reset-password?token=${token}\n\nIf you did not request this, ignore this email.`,
    });

    return { requested: true };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ reset: true }> {
    const tokenHash = createHash('sha256').update(dto.token).digest('hex');
    const record = await this.prisma.passwordResetToken.findFirst({
      where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true, userId: true },
    });

    if (!record) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        'Invalid or expired reset token',
        HttpStatus.BAD_REQUEST,
      );
    }

    const passwordHash = await this.passwordService.hash(dto.newPassword);
    await this.prisma.runInTransaction(async (tx) => {
      await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
      await tx.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });
      await tx.session.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: 'PASSWORD_RESET' },
      });
    });

    return { reset: true };
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<{ changed: true }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, passwordHash: true },
    });
    if (!user || !user.passwordHash) {
      throw new AppException(
        ErrorCode.UNAUTHORIZED,
        'Invalid credentials',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const valid = await this.passwordService.verify(user.passwordHash, dto.currentPassword);
    if (!valid) {
      throw new AppException(
        ErrorCode.UNAUTHORIZED,
        'Invalid credentials',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const passwordHash = await this.passwordService.hash(dto.newPassword);
    await this.prisma.runInTransaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { passwordHash } });
      // Force re-authentication everywhere after a password change.
      await tx.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: 'PASSWORD_CHANGED' },
      });
    });

    return { changed: true };
  }

  async logout(sessionId: string): Promise<{ loggedOut: true }> {
    await this.prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: {
        revokedAt: new Date(),
        revokeReason: 'LOGOUT',
      },
    });
    return { loggedOut: true };
  }

  async revokeSession(dto: RevokeSessionDto, companyId: string): Promise<{ revoked: true }> {
    await this.prisma.session.updateMany({
      where: { id: dto.sessionId, revokedAt: null, user: { companyId } },
      data: {
        revokedAt: new Date(),
        revokeReason: dto.reason ?? 'ADMIN_REVOKED',
      },
    });
    return { revoked: true };
  }

  async issueActivationCode(dto: IssueActivationCodeDto, issuedById: string, companyId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: dto.userId, companyId },
      select: { id: true, status: true },
    });

    if (!user) {
      throw new AppException(ErrorCode.NOT_FOUND, 'User not found', HttpStatus.NOT_FOUND);
    }
    if (user.status !== UserStatus.ACTIVE) {
      throw new AppException(
        ErrorCode.BAD_REQUEST,
        'Cannot issue activation code for inactive user',
        HttpStatus.BAD_REQUEST,
      );
    }

    const config = loadAuthConfig();
    const ttlHours = dto.expiresInHours ?? config.activationCodeTtlHours;
    const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);
    const plaintextCode = this.tokenService.generateActivationCode();
    const codeHash = this.tokenService.hashActivationCode(plaintextCode);

    await this.prisma.activationCode.create({
      data: {
        userId: user.id,
        issuedById,
        codeHash,
        expiresAt,
      },
    });

    return {
      userId: user.id,
      activationCode: plaintextCode,
      expiresAt: expiresAt.toISOString(),
    };
  }

  async activateDevice(dto: ActivateDeviceDto, meta: RequestMeta) {
    const codeHash = this.tokenService.hashActivationCode(dto.activationCode);
    const config = loadAuthConfig();

    const result = await this.prisma.runInTransaction(async (tx) => {
      const codeRecord = await tx.activationCode.findUnique({
        where: { codeHash },
        include: {
          user: { include: { role: true, company: true } },
        },
      });

      if (
        !codeRecord ||
        codeRecord.usedAt !== null ||
        codeRecord.revokedAt !== null ||
        codeRecord.expiresAt < new Date()
      ) {
        throw new AppException(
          ErrorCode.UNAUTHORIZED,
          'Invalid, expired, or already used activation code',
          HttpStatus.UNAUTHORIZED,
        );
      }

      if (codeRecord.user.status !== UserStatus.ACTIVE) {
        throw new AppException(
          ErrorCode.FORBIDDEN,
          'User account is not active',
          HttpStatus.FORBIDDEN,
        );
      }

      // Atomic one-time claim to prevent race-condition replay.
      const claimed = await tx.activationCode.updateMany({
        where: { id: codeRecord.id, usedAt: null },
        data: { usedAt: new Date() },
      });

      if (claimed.count !== 1) {
        throw new AppException(
          ErrorCode.UNAUTHORIZED,
          'Activation code has already been used',
          HttpStatus.UNAUTHORIZED,
        );
      }

      const now = new Date();
      const existingDevice = await tx.device.findFirst({
        where: {
          companyId: codeRecord.user.companyId,
          deviceIdentifier: dto.deviceIdentifier,
        },
        select: { id: true, userId: true },
      });

      if (existingDevice && existingDevice.userId !== codeRecord.userId) {
        throw new AppException(
          ErrorCode.CONFLICT,
          'Device identifier is already registered to another user',
          HttpStatus.CONFLICT,
        );
      }

      const device = existingDevice
        ? await tx.device.update({
            where: { id: existingDevice.id },
            data: {
              userId: codeRecord.userId,
              companyId: codeRecord.user.companyId,
              platform: dto.platform,
              model: dto.model,
              appVersion: dto.appVersion,
              status: DeviceStatus.ACTIVE,
              activatedAt: now,
              revokedAt: null,
              lastSeenAt: now,
            },
          })
        : await tx.device.create({
            data: {
              userId: codeRecord.userId,
              companyId: codeRecord.user.companyId,
              deviceIdentifier: dto.deviceIdentifier,
              platform: dto.platform,
              model: dto.model,
              appVersion: dto.appVersion,
              status: DeviceStatus.ACTIVE,
              activatedAt: now,
              lastSeenAt: now,
            },
          });

      await tx.activationCode.update({
        where: { id: codeRecord.id },
        data: { usedDeviceId: device.id },
      });

      const sessionId = randomUUID();
      const tokenFamilyId = randomUUID();
      const refreshToken = await this.tokenService.signRefreshToken({
        sub: codeRecord.userId,
        sessionId,
        tokenFamilyId,
      });
      const refreshTokenHash = this.tokenService.hashToken(refreshToken);

      await tx.session.create({
        data: {
          id: sessionId,
          userId: codeRecord.userId,
          deviceId: device.id,
          refreshTokenHash,
          tokenFamilyId,
          expiresAt: new Date(Date.now() + config.jwtRefreshExpiresInMs),
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
      });

      const accessToken = await this.tokenService.signAccessToken({
        sub: codeRecord.userId,
        companyId: codeRecord.user.companyId,
        sessionId,
        roleCode: codeRecord.user.role.code,
        deviceId: device.id,
      });

      return {
        accessToken,
        refreshToken,
        device: {
          id: device.id,
          deviceIdentifier: device.deviceIdentifier,
          platform: device.platform,
          status: device.status,
        },
        user: {
          id: codeRecord.user.id,
          companyId: codeRecord.user.companyId,
          companyName: codeRecord.user.company.name,
          name: codeRecord.user.name,
          username: codeRecord.user.username,
          roleCode: codeRecord.user.role.code,
        },
      };
    });

    return result;
  }

  async revokeDevice(
    dto: RevokeDeviceDto,
    companyId: string,
  ): Promise<{ revoked: true; deviceId: string }> {
    await this.prisma.runInTransaction(async (tx) => {
      const device = await tx.device.findFirst({
        where: { id: dto.deviceId, companyId },
        select: { id: true },
      });

      if (!device) {
        throw new AppException(ErrorCode.NOT_FOUND, 'Device not found', HttpStatus.NOT_FOUND);
      }

      const now = new Date();
      await tx.device.update({
        where: { id: dto.deviceId },
        data: {
          status: DeviceStatus.REVOKED,
          revokedAt: now,
        },
      });

      await tx.session.updateMany({
        where: { deviceId: dto.deviceId, revokedAt: null },
        data: {
          revokedAt: now,
          revokeReason: dto.reason ?? 'DEVICE_REVOKED',
        },
      });
    });

    return { revoked: true, deviceId: dto.deviceId };
  }

  private async createSessionAndTokens(params: {
    userId: string;
    companyId: string;
    roleCode: string;
    deviceId: string | null;
    tokenFamilyId: string;
    meta: RequestMeta;
  }) {
    const config = loadAuthConfig();
    const sessionId = randomUUID();

    const refreshToken = await this.tokenService.signRefreshToken({
      sub: params.userId,
      sessionId,
      tokenFamilyId: params.tokenFamilyId,
    });
    const refreshTokenHash = this.tokenService.hashToken(refreshToken);

    await this.prisma.session.create({
      data: {
        id: sessionId,
        userId: params.userId,
        deviceId: params.deviceId,
        refreshTokenHash,
        tokenFamilyId: params.tokenFamilyId,
        expiresAt: new Date(Date.now() + config.jwtRefreshExpiresInMs),
        ipAddress: params.meta.ipAddress,
        userAgent: params.meta.userAgent,
      },
    });

    const accessToken = await this.tokenService.signAccessToken({
      sub: params.userId,
      companyId: params.companyId,
      sessionId,
      roleCode: params.roleCode,
      deviceId: params.deviceId,
    });

    return { accessToken, refreshToken };
  }
}
