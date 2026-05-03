import {
  Controller,
  Get,
  Patch,
  Delete,
  Post,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { IsString, IsNotEmpty, MinLength, MaxLength, IsEmail } from 'class-validator';

class CreateApiKeyDto {
  @IsString()
  @IsNotEmpty()
  name: string;
}

class ChangePasswordDto {
  @IsString()
  @IsNotEmpty()
  currentPassword: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword: string;
}

class InitiateEmailChangeDto {
  @IsEmail()
  newEmail: string;
}

class VerifyCodeDto {
  @IsString()
  @IsNotEmpty()
  code: string;
}

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private users: UsersService) {}

  @Get('me')
  async getProfile(@CurrentUser() user: any) {
    return { success: true, data: await this.users.getProfile(user.id) };
  }

  @Public()
  @Get('profile/:username')
  @ApiOperation({ summary: 'Get public user profile' })
  async getPublicProfile(@Param('username') username: string) {
    return { success: true, data: await this.users.getPublicProfile(username) };
  }

  @Patch('me')
  async updateProfile(@CurrentUser() user: any, @Body() dto: UpdateProfileDto) {
    return { success: true, data: await this.users.updateProfile(user.id, dto) };
  }

  @Post('me/change-password')
  @HttpCode(HttpStatus.OK)
  async changePassword(@CurrentUser() user: any, @Body() dto: ChangePasswordDto) {
    await this.users.changePassword(user.id, dto.currentPassword, dto.newPassword);
    return { success: true, message: 'Password changed successfully' };
  }

  @Post('me/email-change/initiate')
  @HttpCode(HttpStatus.OK)
  async initiateEmailChange(@CurrentUser() user: any, @Body() dto: InitiateEmailChangeDto) {
    await this.users.initiateEmailChange(user.id, dto.newEmail);
    return { success: true, message: 'Verification code sent to your current email' };
  }

  @Post('me/email-change/verify-old')
  @HttpCode(HttpStatus.OK)
  async verifyOldEmailCode(@CurrentUser() user: any, @Body() dto: VerifyCodeDto) {
    const result = await this.users.verifyOldEmailCode(user.id, dto.code);
    return { success: true, data: result, message: 'Code sent to new email' };
  }

  @Post('me/email-change/verify-new')
  @HttpCode(HttpStatus.OK)
  async verifyNewEmailCode(@CurrentUser() user: any, @Body() dto: VerifyCodeDto) {
    const result = await this.users.verifyNewEmailCode(user.id, dto.code);
    return { success: true, data: result, message: 'Email changed successfully' };
  }

  @Delete('me')
  @HttpCode(HttpStatus.OK)
  async deleteAccount(@CurrentUser() user: any) {
    await this.users.deleteAccount(user.id);
    return { success: true, message: 'Account deleted' };
  }

  @Get('me/api-keys')
  async getApiKeys(@CurrentUser() user: any) {
    return { success: true, data: await this.users.getApiKeys(user.id) };
  }

  @Post('me/api-keys')
  async createApiKey(@CurrentUser() user: any, @Body() dto: CreateApiKeyDto) {
    return { success: true, data: await this.users.createApiKey(user.id, dto.name) };
  }

  @Delete('me/api-keys/:id')
  @HttpCode(HttpStatus.OK)
  async revokeApiKey(@CurrentUser() user: any, @Param('id') id: string) {
    await this.users.revokeApiKey(user.id, id);
    return { success: true, message: 'API key revoked' };
  }
}
