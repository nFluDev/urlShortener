import { Controller, Get, Param, Query, ParseIntPipe, DefaultValuePipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AdminGuard } from '../../common/guards/admin.guard';

@ApiTags('analytics')
@ApiBearerAuth()
@Controller('analytics')
export class AnalyticsController {
  constructor(private analytics: AnalyticsService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get aggregated analytics for all user links' })
  @ApiQuery({ name: 'days', required: false })
  async getUserAnalytics(
    @CurrentUser() user: any,
    @Query('days', new DefaultValuePipe(30), ParseIntPipe) days: number,
  ) {
    return { success: true, data: await this.analytics.getUserAnalytics(user.id, Math.min(days, 365)) };
  }

  @Get('links/:id')
  @ApiOperation({ summary: 'Get analytics for a specific link' })
  @ApiQuery({ name: 'days', required: false })
  async getLinkAnalytics(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Query('days', new DefaultValuePipe(30), ParseIntPipe) days: number,
  ) {
    return { success: true, data: await this.analytics.getLinkAnalytics(user.id, id, Math.min(days, 365)) };
  }

  @Get('admin')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Global analytics (admin only)' })
  @ApiQuery({ name: 'days', required: false })
  async getAdminAnalytics(
    @Query('days', new DefaultValuePipe(30), ParseIntPipe) days: number,
  ) {
    return { success: true, data: await this.analytics.getAdminAnalytics(Math.min(days, 365)) };
  }
}
