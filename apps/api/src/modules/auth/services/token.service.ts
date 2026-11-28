import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHmac, randomBytes } from 'node:crypto';
import { loadAuthConfig } from '../../../config/auth.config';
import { JwtAccessPayload, JwtRefreshPayload } from '../interfaces/authenticated-user.interface';

@Injectable()
export class TokenService {
  constructor(@Inject(JwtService) private readonly jwtService: JwtService) {}

  async signAccessToken(payload: JwtAccessPayload): Promise<string> {
    const config = loadAuthConfig();
    return this.jwtService.signAsync(payload, {
      secret: config.jwtAccessSecret,
      expiresIn: config.jwtAccessExpiresIn,
    });
  }

  async signRefreshToken(payload: JwtRefreshPayload): Promise<string> {
    const config = loadAuthConfig();
    return this.jwtService.signAsync(payload, {
      secret: config.jwtRefreshSecret,
      expiresIn: config.jwtRefreshExpiresIn,
    });
  }

  async verifyRefreshToken(token: string): Promise<JwtRefreshPayload> {
    const config = loadAuthConfig();
    return this.jwtService.verifyAsync<JwtRefreshPayload>(token, {
      secret: config.jwtRefreshSecret,
    });
  }

  hashToken(token: string): string {
    const config = loadAuthConfig();
    return createHmac('sha256', config.activationCodeHmacSecret).update(token).digest('hex');
  }

  generateActivationCode(): string {
    // 8-character uppercase alphanumeric code (e.g. "A7K9M2XP")
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = randomBytes(8);
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += alphabet[bytes[i] % alphabet.length];
    }
    return code;
  }

  hashActivationCode(code: string): string {
    const config = loadAuthConfig();
    return createHmac('sha256', config.activationCodeHmacSecret)
      .update(code.trim().toUpperCase())
      .digest('hex');
  }
}
