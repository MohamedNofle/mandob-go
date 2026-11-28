import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TripStatus } from '@prisma/client';
import {
  IsDateString,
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
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

export class CreateTripDto {
  @ApiProperty({ example: 'TRIP-0001' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  tripNumber: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  representativeId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  driverId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  vehicleId: string;

  @ApiPropertyOptional({ example: '2026-11-27T08:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  plannedStartAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class AddTripOrderDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  orderId: string;

  @ApiPropertyOptional({ example: 1, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(9999)
  sequenceOrder?: number;
}

export class ChangeTripStatusDto {
  @ApiProperty({ enum: TripStatus })
  @IsEnum(TripStatus)
  status: TripStatus;

  @ApiPropertyOptional({ example: 'Vehicle broke down' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  closeExceptionReason?: string;
}

export class TripQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: TripStatus })
  @IsOptional()
  @IsEnum(TripStatus)
  status?: TripStatus;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  representativeId?: string;
}
