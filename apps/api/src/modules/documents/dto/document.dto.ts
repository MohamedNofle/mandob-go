import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

export class CreateDocumentDto {
  @ApiProperty({ example: 'delivery-proof.jpg' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  fileName: string;

  @ApiProperty({ example: 'orders/uuid/proof-uuid.jpg' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  storageKey: string;

  @ApiProperty({ example: 'image/jpeg' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  mimeType: string;

  @ApiProperty({ example: 51234, minimum: 1 })
  @IsInt()
  @Min(1)
  fileSize: number;

  @ApiProperty({ example: 'sha256hex...' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  checksum: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  orderId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  tripId?: string;
}

export class DocumentQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  orderId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  tripId?: string;
}

export class CreateUploadSessionDto {
  @ApiProperty({ example: 'delivery-proof.jpg' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  fileName: string;

  @ApiProperty({ example: 'image/jpeg' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  mimeType: string;

  @ApiProperty({ example: 51234, minimum: 1 })
  @IsInt()
  @Min(1)
  fileSize: number;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  orderId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  tripId?: string;
}

export class CompleteUploadDto {
  @ApiProperty({ example: 'sha256hex...', description: 'Expected SHA-256 of the uploaded file' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  checksum: string;
}
