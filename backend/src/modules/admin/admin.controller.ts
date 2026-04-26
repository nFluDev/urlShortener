import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { AdminGuard } from '../../common/guards/admin.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { IsOptional, IsString, IsDateString, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';
import { AnalyticsService } from '../analytics/analytics.service';

class BanUserDto {
  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}

class SetLimitsDto {
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  dailyLinkLimit?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  monthlyLinkLimit?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  yearlyLinkLimit?: number;
}

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private admin: AdminService,
    private analytics: AnalyticsService,
  ) {}

  @Get('users')
  @ApiOperation({ summary: 'List all users' })
  async getUsers(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('search') search?: string,
    @Query('role') role?: string,
  ) {
    return { success: true, data: await this.admin.getUsers({ page, limit: Math.min(limit, 100), search, role }) };
  }

  @Get('links')
  @ApiOperation({ summary: 'List all links' })
  async getLinks(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('search') search?: string,
    @Query('userId') userId?: string,
  ) {
    return { success: true, data: await this.admin.getAllLinks({ page, limit: Math.min(limit, 100), search, userId }) };
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Global analytics' })
  async getAnalytics(
    @Query('days', new DefaultValuePipe(30), ParseIntPipe) days: number,
  ) {
    return { success: true, data: await this.analytics.getAdminAnalytics(days) };
  }

  @Get('users/:id')
  @ApiOperation({ summary: 'Get detailed stats for a user' })
  async getUserStats(@Param('id') id: string) {
    return { success: true, data: await this.admin.getUserStats(id) };
  }

  @Post('users/:id/ban')
  @HttpCode(HttpStatus.OK)
  async banUser(
    @CurrentUser() admin: any,
    @Param('id') id: string,
    @Body() dto: BanUserDto,
  ) {
    const expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : undefined;
    return { success: true, data: await this.admin.banUser(admin.id, id, dto.reason, expiresAt) };
  }

  @Post('users/:id/unban')
  @HttpCode(HttpStatus.OK)
  async unbanUser(@CurrentUser() admin: any, @Param('id') id: string) {
    await this.admin.unbanUser(admin.id, id);
    return { success: true, message: 'User unbanned' };
  }

  @Patch('users/:id/limits')
  async setLimits(@Param('id') id: string, @Body() dto: SetLimitsDto) {
    return { success: true, data: await this.admin.setUserLimits(id, dto) };
  }

  @Post('users/:id/promote')
  @HttpCode(HttpStatus.OK)
  async promote(@Param('id') id: string) {
    return { success: true, data: await this.admin.promoteToAdmin(id) };
  }

  @Post('users/:id/demote')
  @HttpCode(HttpStatus.OK)
  async demote(@CurrentUser() admin: any, @Param('id') id: string) {
    return { success: true, data: await this.admin.demoteFromAdmin(admin.id, id) };
  }

  @Delete('links/:id')
  @HttpCode(HttpStatus.OK)
  async deleteLink(@CurrentUser() admin: any, @Param('id') id: string) {
    await this.admin.deleteLink(admin.id, id);
    return { success: true, message: 'Link deleted' };
  }

  @Delete('users/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Permanently delete a user and all their data' })
  async deleteUser(@CurrentUser() admin: any, @Param('id') id: string) {
    await this.admin.deleteUser(admin.id, id);
    return { success: true, message: 'User permanently deleted' };
  }
}
