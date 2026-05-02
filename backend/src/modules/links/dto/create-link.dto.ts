import {
  IsUrl,
  IsString,
  IsOptional,
  IsDateString,
  IsArray,
  MaxLength,
  MinLength,
  Matches,
  IsNumber,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateLinkDto {
  @ApiProperty({ example: 'https://example.com/very/long/url' })
  @IsUrl({ require_protocol: true }, { message: 'Invalid URL' })
  originalUrl: string;

  @ApiPropertyOptional({ example: 'my-cool-link' })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  @Matches(/^[a-zA-Z0-9_-]+$/, { message: 'Alias may only contain letters, numbers, underscores, and hyphens' })
  customAlias?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  domainId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  previewImageId?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  tags?: string[];

  @ApiPropertyOptional({ example: '2025-12-31T23:59:59Z' })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional({ description: 'Duration in seconds (alternative to expiresAt)' })
  @IsOptional()
  @IsNumber()
  @Min(60)
  @Type(() => Number)
  expireAfterSeconds?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(128)
  password?: string;
}
