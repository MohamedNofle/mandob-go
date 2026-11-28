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

export class RecordDeliveryEventDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  orderId: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  tripId?: string;

  @ApiProperty({ example: 'DELIVERED' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  eventType: string;

  @ApiProperty({ example: '2026-11-26T10:00:00.000Z', description: 'Device local event time' })
  @IsDateString()
  deviceEventAt: string;

  @ApiProperty({ example: 42, description: 'Monotonic per-device sequence' })
  @IsInt()
  @Min(0)
  deviceSequence: number;

  @ApiProperty({ format: 'uuid', description: 'Client-generated idempotency key' })
  @IsUUID()
  idempotencyKey: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @ApiPropertyOptional({ type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
