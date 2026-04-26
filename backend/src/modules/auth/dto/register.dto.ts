import { IsEmail, IsString, MinLength, MaxLength, Matches, IsOptional, IsBoolean, Equals } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

const RESERVED_USERNAMES = ['admin', 'root', 'system', 'api', 'support', 'help', 'billing',
  'login', 'register', 'dashboard', 'settings', 'profile', 'about', 'contact',
  'terms', 'privacy', 'docs', 'uploads', 'static', 'assets'];

export class RegisterDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail({}, { message: 'Invalid email address' })
  email: string;

  @ApiProperty({ example: 'johndoe' })
  @IsString()
  @MinLength(3)
  @MaxLength(30)
  @Matches(/^[a-zA-Z0-9_-]+$/, { message: 'Username may only contain letters, numbers, underscores, and hyphens' })
  username: string;

  @ApiProperty({ example: 'SecurePass123!' })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(128)
  password: string;

  @ApiProperty({ example: 'John Doe', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  displayName?: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  @Equals(true, { message: 'You must accept the Terms of Service to register' })
  acceptedTerms: boolean;
}
