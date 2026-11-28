import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class CreateImportJobDto {
  @ApiProperty({ example: 'orders.xlsx' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  fileName: string;

  @ApiProperty({ example: 'imports/uuid/orders.xlsx' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  storageKey: string;
}

export class ImportOrderRowDto {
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
}

export class CommitImportJobDto {
  @ApiProperty({ type: [ImportOrderRowDto] })
  @IsArray()
  @ArrayMaxSize(1000)
  @ValidateNested({ each: true })
  @Type(() => ImportOrderRowDto)
  rows: ImportOrderRowDto[];

  @ApiPropertyOptional({ type: 'object', additionalProperties: true })
  @IsOptional()
  columnMapping?: Record<string, unknown>;
}
