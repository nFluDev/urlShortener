import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { startOfYesterday, endOfYesterday } from 'date-fns';

@Injectable()
export class AnalyticsAggregationWorker {
  private readonly logger = new Logger(AnalyticsAggregationWorker.name);

  constructor(private prisma: PrismaService) {}

  @Cron('0 1 * * *')
  async aggregateDailyStats() {
    this.logger.log('Running daily analytics aggregation...');

    try {
      const from = startOfYesterday();
      const to = endOfYesterday();

      const clicks = await this.prisma.click.groupBy({
        by: ['linkId'],
        where: { clickedAt: { gte: from, lte: to } },
        _count: { id: true },
      });

      for (const record of clicks) {
        const date = new Date(from);
        date.setHours(0, 0, 0, 0);

        await this.prisma.dailyStats.upsert({
          where: { linkId_date: { linkId: record.linkId, date } },
          create: { linkId: record.linkId, date, clicks: record._count.id },
          update: { clicks: record._count.id },
        });
      }

      this.logger.log(`Aggregated stats for ${clicks.length} links`);
    } catch (err) {
      this.logger.error('Daily aggregation failed', err);
    }
  }
}
