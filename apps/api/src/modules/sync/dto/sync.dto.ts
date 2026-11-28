import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

export class PushSyncOperationDto {
  @ApiProperty({ format: 'uuid', description: 'Client operation id (idempotency)' })
  @IsUUID()
  operationId: string;

  @ApiProperty({ example: 'order' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  entityType: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  entityId: string;

  @ApiProperty({ example: 'create' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  operationType: string;

  @ApiProperty({ example: 42 })
  @IsInt()
  @Min(0)
  deviceSequence: number;

  @ApiProperty({ type: 'object', additionalProperties: true })
  @IsObject()
  payload: Record<string, unknown>;

  @ApiProperty({ example: '2026-11-26T10:00:00.000Z' })
  @IsDateString()
  clientCreatedAt: string;
}

export class SyncQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  deviceId?: string;
}
