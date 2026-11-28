import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DevicePlatform } from '@prisma/client';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class IssueActivationCodeDto {
  @ApiProperty({ format: 'uuid', description: 'Representative user ID' })
  @IsUUID()
  userId: string;

  @ApiPropertyOptional({ default: 24, minimum: 1, maximum: 168 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(168)
  expiresInHours?: number;
}

export class ActivateDeviceDto {
  @ApiProperty({ example: 'A7K9M2XP' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  activationCode: string;

  @ApiProperty({ example: 'android-device-uuid-1234' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(191)
  deviceIdentifier: string;

  @ApiProperty({ enum: DevicePlatform, default: DevicePlatform.ANDROID })
  @IsEnum(DevicePlatform)
  platform: DevicePlatform;

  @ApiPropertyOptional({ example: 'Samsung Galaxy A54' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  model?: string;

  @ApiPropertyOptional({ example: '1.0.0' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  appVersion?: string;
}

export class RevokeDeviceDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  deviceId: string;

  @ApiPropertyOptional({ example: 'Lost device' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  reason?: string;
}

export class RevokeSessionDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  sessionId: string;

  @ApiPropertyOptional({ example: 'Admin forced logout' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  reason?: string;
}
