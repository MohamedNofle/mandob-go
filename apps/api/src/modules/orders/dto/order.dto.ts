import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus } from '@prisma/client';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

export class CreateOrderDto {
  @ApiProperty({ example: 'ORD-0001' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  orderNumber: string;

  @ApiProperty({ example: 'Ahmed Hassan' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  customerName: string;

  @ApiProperty({ example: '+201000000200' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  customerPhone: string;

  @ApiProperty({ example: '12 Nile St, Cairo' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  address: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @ApiPropertyOptional({ type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  extraFields?: Record<string, unknown>;
}

export class UpdateOrderDto {
  @ApiPropertyOptional({ example: 'Ahmed Hassan' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  customerName?: string;

  @ApiPropertyOptional({ example: '+201000000200' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  customerPhone?: string;

  @ApiPropertyOptional({ example: '12 Nile St, Cairo' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @ApiPropertyOptional({ type: 'object', additionalProperties: true })
  @IsOptional()
  @IsObject()
  extraFields?: Record<string, unknown>;

  @ApiProperty({ example: 1, description: 'Expected version for optimistic locking' })
  @IsInt()
  @Min(1)
  version: number;
}

export class ChangeOrderStatusDto {
  @ApiProperty({ enum: OrderStatus })
  @IsEnum(OrderStatus)
  status: OrderStatus;

  @ApiPropertyOptional({ example: 'Customer unavailable' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  reasonCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reasonNotes?: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  version: number;
}

export class ArchiveOrderDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  version: number;
}

export class OrderQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: OrderStatus })
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  search?: string;
}
