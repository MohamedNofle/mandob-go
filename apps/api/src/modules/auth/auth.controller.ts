import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { RequirePermissions } from './decorators/permissions.decorator';
import { Public } from './decorators/public.decorator';
import {
  ActivateDeviceDto,
  IssueActivationCodeDto,
  RevokeDeviceDto,
  RevokeSessionDto,
} from './dto/activate-device.dto';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { TwoFactorDto } from './dto/two-factor.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { AuthenticatedUser } from './interfaces/authenticated-user.interface';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate user with username/phone and password' })
  async login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.authService.login(dto, {
      ipAddress: req.ip,
      userAgent: req.header('user-agent'),
    });
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate mobile device using one-time activation code' })
  async activate(@Body() dto: ActivateDeviceDto, @Req() req: Request) {
    return this.authService.activateDevice(dto, {
      ipAddress: req.ip,
      userAgent: req.header('user-agent'),
    });
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token and issue a new access token' })
  async refresh(@Body() dto: RefreshTokenDto, @Req() req: Request) {
    return this.authService.refresh(dto, {
      ipAddress: req.ip,
      userAgent: req.header('user-agent'),
    });
  }

  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke current session' })
  async logout(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.logout(user.sessionId);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request a password reset link by username or phone' })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.requestPasswordReset(dto);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset password using a one-time token' })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @ApiBearerAuth()
  @Post('2fa/setup')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate a TOTP secret (not enabled until verified)' })
  setupTwoFactor(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.setupTwoFactor(user.id, user.username);
  }

  @ApiBearerAuth()
  @Post('2fa/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Enable two-factor authentication with a TOTP code' })
  verifyTwoFactor(@CurrentUser() user: AuthenticatedUser, @Body() dto: TwoFactorDto) {
    return this.authService.verifyTwoFactor(user.id, dto.code);
  }

  @ApiBearerAuth()
  @Post('2fa/disable')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Disable two-factor authentication with a TOTP code' })
  disableTwoFactor(@CurrentUser() user: AuthenticatedUser, @Body() dto: TwoFactorDto) {
    return this.authService.disableTwoFactor(user.id, dto.code);
  }

  @ApiBearerAuth()
  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Change the current user password and revoke all sessions' })
  changePassword(@CurrentUser() user: AuthenticatedUser, @Body() dto: ChangePasswordDto) {
    return this.authService.changePassword(user.id, dto);
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Get current authenticated user profile and permissions' })
  me(@CurrentUser() user: AuthenticatedUser) {
    return user;
  }

  @ApiBearerAuth()
  @RequirePermissions('devices.manage')
  @Post('activation-codes')
  @ApiOperation({ summary: 'Issue a one-time device activation code for a representative' })
  async issueActivationCode(
    @Body() dto: IssueActivationCodeDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.authService.issueActivationCode(dto, user.id, user.companyId);
  }

  @ApiBearerAuth()
  @RequirePermissions('devices.manage')
  @Post('revoke-device')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke a device and all its active sessions' })
  async revokeDevice(@Body() dto: RevokeDeviceDto, @CurrentUser() user: AuthenticatedUser) {
    return this.authService.revokeDevice(dto, user.companyId);
  }

  @ApiBearerAuth()
  @RequirePermissions('users.status')
  @Post('revoke-session')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke a specific user session' })
  async revokeSession(@Body() dto: RevokeSessionDto, @CurrentUser() user: AuthenticatedUser) {
    return this.authService.revokeSession(dto, user.companyId);
  }
}
