import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EmployeeStatus } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateRepresentativeDto {
  @ApiProperty({ format: 'uuid', description: 'Linked user account ID' })
  @IsUUID()
  userId: string;

  @ApiProperty({ example: 'EMP-0001' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  employeeCode: string;

  @ApiPropertyOptional({ example: '29001011234567' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  nationalId?: string;

  @ApiPropertyOptional({ example: '2024-01-15' })
  @IsOptional()
  @IsDateString()
  hiredAt?: string;
}

export class UpdateRepresentativeDto {
  @ApiPropertyOptional({ example: 'EMP-0001' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  employeeCode?: string;

  @ApiPropertyOptional({ example: '29001011234567' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  nationalId?: string;

  @ApiPropertyOptional({ enum: EmployeeStatus })
  @IsOptional()
  @IsEnum(EmployeeStatus)
  status?: EmployeeStatus;

  @ApiPropertyOptional({ example: '2024-01-15' })
  @IsOptional()
  @IsDateString()
  hiredAt?: string;
}

export class CreateDriverDto {
  @ApiProperty({ example: 'Mohamed Ali' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @ApiProperty({ example: '+201000000010' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  phone: string;

  @ApiProperty({ example: 'DRV-0001' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  employeeCode: string;

  @ApiPropertyOptional({ example: 'A123456' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  licenseNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class UpdateDriverDto {
  @ApiPropertyOptional({ example: 'Mohamed Ali' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string;

  @ApiPropertyOptional({ example: '+201000000010' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  phone?: string;

  @ApiPropertyOptional({ example: 'DRV-0001' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  employeeCode?: string;

  @ApiPropertyOptional({ example: 'A123456' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  licenseNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @ApiPropertyOptional({ enum: EmployeeStatus })
  @IsOptional()
  @IsEnum(EmployeeStatus)
  status?: EmployeeStatus;
}
