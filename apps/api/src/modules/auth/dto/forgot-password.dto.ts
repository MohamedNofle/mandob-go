import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'admin', description: 'Username or phone number' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  identifier: string;
}
