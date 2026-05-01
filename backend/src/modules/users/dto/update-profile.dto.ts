import { IsString, IsOptional, MaxLength, IsUrl, ValidateIf } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProfileDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  displayName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  bio?: string;

  @ApiPropertyOptional()
  @Transform(({ value }) => (value === '' || value === null) ? null : value)
  @ValidateIf((o) => o.patreonUrl !== null && o.patreonUrl !== undefined)
  @IsUrl({ require_tld: true, require_protocol: true, protocols: ['http', 'https'] }, { message: 'Invalid Patreon URL' })
  patreonUrl?: string | null;

  @ApiPropertyOptional()
  @Transform(({ value }) => (value === '' || value === null) ? null : value)
  @ValidateIf((o) => o.donationUrl !== null && o.donationUrl !== undefined)
  @IsUrl({ require_tld: true, require_protocol: true, protocols: ['http', 'https'] }, { message: 'Invalid donation URL' })
  donationUrl?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  avatarId?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  donateLinks?: string | null;
}
