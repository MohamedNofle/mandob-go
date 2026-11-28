import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin', description: 'Username or phone number' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  identifier: string;

  @ApiProperty({ example: 'MandobAdmin@2026!' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @MaxLength(128)
  password: string;

  @ApiPropertyOptional({ example: '123456', description: 'TOTP code when MFA is enabled' })
  @IsOptional()
  @IsString()
  @MaxLength(8)
  twoFactorCode?: string;
}
