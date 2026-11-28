import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { VehicleStatus } from '@prisma/client';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

export class CreateVehicleDto {
  @ApiProperty({ example: 'ABC' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  plateLetters: string;

  @ApiProperty({ example: '1234' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  plateNumbers: string;

  @ApiProperty({ example: 'Delivery Van' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  vehicleType: string;

  @ApiPropertyOptional({ example: 2022, minimum: 1900, maximum: 2100 })
  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2100)
  modelYear?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class UpdateVehicleDto {
  @ApiPropertyOptional({ example: 'ABC' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  plateLetters?: string;

  @ApiPropertyOptional({ example: '1234' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  plateNumbers?: string;

  @ApiPropertyOptional({ example: 'Delivery Van' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  vehicleType?: string;

  @ApiPropertyOptional({ example: 2022, minimum: 1900, maximum: 2100 })
  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2100)
  modelYear?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @ApiPropertyOptional({ enum: VehicleStatus })
  @IsOptional()
  @IsEnum(VehicleStatus)
  status?: VehicleStatus;
}

export class VehicleQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: VehicleStatus })
  @IsOptional()
  @IsEnum(VehicleStatus)
  status?: VehicleStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  search?: string;
}
