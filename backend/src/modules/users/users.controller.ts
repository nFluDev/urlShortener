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
import { IsString, IsNotEmpty } from 'class-validator';

class CreateApiKeyDto {
  @IsString()
  @IsNotEmpty()
  name: string;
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
