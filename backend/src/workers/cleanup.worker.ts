import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class CleanupWorker {
  private readonly logger = new Logger(CleanupWorker.name);

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  @Cron('0 */6 * * *')
  async cleanupExpiredLinks() {
    try {
      const expired = await this.prisma.link.findMany({
        where: { expiresAt: { lt: new Date() }, isActive: true },
        select: { id: true, shortCode: true, customAlias: true },
      });

      if (expired.length === 0) return;

      await this.prisma.link.updateMany({
        where: { id: { in: expired.map((l) => l.id) } },
        data: { isActive: false },
      });

      for (const link of expired) {
        await this.redis.del(`link:${link.shortCode}`);
        if (link.customAlias) await this.redis.del(`link:${link.customAlias}`);
      }

      this.logger.log(`Deactivated ${expired.length} expired links`);
    } catch (err) {
      this.logger.error('Link cleanup failed', err);
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async cleanupOldPasswordResets() {
    try {
      const result = await this.prisma.passwordReset.deleteMany({
        where: {
          OR: [
            { expiresAt: { lt: new Date() } },
            { usedAt: { not: null } },
          ],
        },
      });
      this.logger.log(`Cleaned up ${result.count} old password reset tokens`);
    } catch (err) {
      this.logger.error('Password reset cleanup failed', err);
    }
  }

  @Cron(CronExpression.EVERY_WEEK)
  async cleanupExpiredBans() {
    try {
      const result = await this.prisma.ban.updateMany({
        where: { expiresAt: { lt: new Date() }, isActive: true },
        data: { isActive: false },
      });
      this.logger.log(`Deactivated ${result.count} expired bans`);
    } catch (err) {
      this.logger.error('Ban cleanup failed', err);
    }
  }
}
