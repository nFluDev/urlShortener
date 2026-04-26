import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { subDays, startOfDay, endOfDay, eachDayOfInterval, format } from 'date-fns';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getLinkAnalytics(userId: string, linkId: string, days = 30) {
    const link = await this.prisma.link.findFirst({ where: { id: linkId, userId } });
    if (!link) throw new NotFoundException('Link not found');

    const allTime = days === 0;
    const from = allTime ? new Date(0) : startOfDay(subDays(new Date(), days));
    const chartFrom = allTime ? startOfDay(subDays(new Date(), 365)) : from;
    const to = endOfDay(new Date());

    const [clicks, dailyStats, countries, devices, browsers, referers] = await Promise.all([
      this.prisma.click.count({ where: { linkId, clickedAt: { gte: from, lte: to } } }),
      this.getDailyClicks(linkId, chartFrom, to),
      this.getGroupedStats(linkId, 'country', from, to),
      this.getGroupedStats(linkId, 'device', from, to),
      this.getGroupedStats(linkId, 'browser', from, to),
      this.getGroupedStats(linkId, 'referer', from, to),
    ]);

    return {
      totalClicks: link.totalClicks,
      periodClicks: clicks,
      dailyClicks: dailyStats,
      countries,
      devices,
      browsers,
      referers,
    };
  }

  async getUserAnalytics(userId: string, days = 30) {
    const allTime = days === 0;
    const from = allTime ? new Date(0) : startOfDay(subDays(new Date(), days));
    const chartFrom = allTime ? startOfDay(subDays(new Date(), 365)) : from;
    const to = endOfDay(new Date());

    const links = await this.prisma.link.findMany({
      where: { userId, isActive: true },
      select: { id: true },
    });
    const linkIds = links.map((l) => l.id);

    if (!linkIds.length) {
      return {
        totalClicks: 0,
        periodClicks: 0,
        dailyClicks: [],
        topLinks: [],
        countries: [],
        devices: [],
        browsers: [],
        referers: [],
      };
    }

    const [totalClicks, periodClicks, dailyClicks, topLinks, countries, devices, browsers, referers] =
      await Promise.all([
        this.prisma.link.aggregate({
          where: { userId, isActive: true },
          _sum: { totalClicks: true },
        }),
        this.prisma.click.count({
          where: { linkId: { in: linkIds }, clickedAt: { gte: from, lte: to } },
        }),
        this.getAggregatedDailyClicks(linkIds, chartFrom, to),
        this.getTopLinks(userId, from, to),
        this.getAggregatedGroupedStats(linkIds, 'country', from, to),
        this.getAggregatedGroupedStats(linkIds, 'device', from, to),
        this.getAggregatedGroupedStats(linkIds, 'browser', from, to),
        this.getAggregatedGroupedStats(linkIds, 'referer', from, to),
      ]);

    return {
      totalClicks: totalClicks._sum.totalClicks || 0,
      periodClicks,
      dailyClicks,
      topLinks,
      countries,
      devices,
      browsers,
      referers,
    };
  }

  async getAdminAnalytics(days = 30) {
    const allTime = days === 0;
    const from = allTime ? new Date(0) : startOfDay(subDays(new Date(), days));
    const chartFrom = allTime ? startOfDay(subDays(new Date(), 365)) : from;
    const to = endOfDay(new Date());

    const [totalUsers, totalLinks, totalClicks, periodClicks, newUsers, dailyClicks] =
      await Promise.all([
        this.prisma.user.count({ where: { isActive: true } }),
        this.prisma.link.count({ where: { isActive: true } }),
        this.prisma.click.count(),
        this.prisma.click.count({ where: { clickedAt: { gte: from, lte: to } } }),
        this.prisma.user.count({ where: { createdAt: { gte: from } } }),
        this.getSystemDailyClicks(chartFrom, to),
      ]);

    return {
      totalUsers,
      totalLinks,
      totalClicks,
      periodClicks,
      newUsers,
      dailyClicks,
    };
  }

  private async getDailyClicks(linkId: string, from: Date, to: Date) {
    const clicks = await this.prisma.click.groupBy({
      by: ['clickedAt'],
      where: { linkId, clickedAt: { gte: from, lte: to } },
      _count: { id: true },
    });

    return this.fillDailyGaps(clicks, from, to);
  }

  private async getAggregatedDailyClicks(linkIds: string[], from: Date, to: Date) {
    const clicks = await this.prisma.click.findMany({
      where: { linkId: { in: linkIds }, clickedAt: { gte: from, lte: to } },
      select: { clickedAt: true },
    });

    const map: Record<string, number> = {};
    clicks.forEach((c) => {
      const day = format(c.clickedAt, 'yyyy-MM-dd');
      map[day] = (map[day] || 0) + 1;
    });

    const days = eachDayOfInterval({ start: from, end: to });
    return days.map((d) => ({
      date: format(d, 'yyyy-MM-dd'),
      clicks: map[format(d, 'yyyy-MM-dd')] || 0,
    }));
  }

  private async getSystemDailyClicks(from: Date, to: Date) {
    const clicks = await this.prisma.click.findMany({
      where: { clickedAt: { gte: from, lte: to } },
      select: { clickedAt: true },
    });

    const map: Record<string, number> = {};
    clicks.forEach((c) => {
      const day = format(c.clickedAt, 'yyyy-MM-dd');
      map[day] = (map[day] || 0) + 1;
    });

    const days = eachDayOfInterval({ start: from, end: to });
    return days.map((d) => ({
      date: format(d, 'yyyy-MM-dd'),
      clicks: map[format(d, 'yyyy-MM-dd')] || 0,
    }));
  }

  private async getGroupedStats(linkId: string, field: string, from: Date, to: Date) {
    const results = await this.prisma.click.groupBy({
      by: [field as any],
      where: { linkId, clickedAt: { gte: from, lte: to } },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 20,
    });

    return results.map((r) => ({
      label: r[field] || 'Unknown',
      count: r._count.id,
    }));
  }

  private async getAggregatedGroupedStats(linkIds: string[], field: string, from: Date, to: Date) {
    const results = await this.prisma.click.groupBy({
      by: [field as any],
      where: { linkId: { in: linkIds }, clickedAt: { gte: from, lte: to } },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 20,
    });

    return results.map((r) => ({
      label: r[field] || 'Unknown',
      count: r._count.id,
    }));
  }

  private async getTopLinks(userId: string, from: Date, to: Date) {
    const links = await this.prisma.link.findMany({
      where: { userId, isActive: true },
      select: {
        id: true,
        shortCode: true,
        customAlias: true,
        title: true,
        originalUrl: true,
        totalClicks: true,
        _count: { select: { clicks: { where: { clickedAt: { gte: from, lte: to } } } } },
      },
      orderBy: { totalClicks: 'desc' },
      take: 10,
    });

    return links.map((l) => ({
      ...l,
      periodClicks: l._count.clicks,
    }));
  }

  private fillDailyGaps(
    clicks: { clickedAt: Date; _count: { id: number } }[],
    from: Date,
    to: Date,
  ) {
    const map: Record<string, number> = {};
    clicks.forEach((c) => {
      const day = format(c.clickedAt, 'yyyy-MM-dd');
      map[day] = (map[day] || 0) + c._count.id;
    });

    const days = eachDayOfInterval({ start: from, end: to });
    return days.map((d) => ({
      date: format(d, 'yyyy-MM-dd'),
      clicks: map[format(d, 'yyyy-MM-dd')] || 0,
    }));
  }
}
