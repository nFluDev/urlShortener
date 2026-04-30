import { Injectable, NotFoundException, GoneException, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import * as geoip from 'geoip-lite';
import { UAParser } from 'ua-parser-js';
import * as bcrypt from 'bcrypt';

const LINK_CACHE_TTL = 3600;

@Injectable()
export class RedirectService {
  private readonly logger = new Logger(RedirectService.name);

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  async resolveCode(code: string): Promise<any> {
    let link = await this.redis.getJson<any>(`link:${code}`);
    let needsRecache = false;

    if (!link) {
      link = await this.prisma.link.findFirst({
        where: {
          OR: [{ shortCode: code }, { customAlias: code }],
          isActive: true,
        },
        include: { domain: { select: { domain: true } } },
      });
      if (link) needsRecache = true;
    }

    if (!link) throw new NotFoundException('Link not found');

    // Populate previewImageUrl regardless of whether it came from cache or DB.
    // links.service caches without this URL, so we must heal it here.
    if (link.previewImageId && !link.previewImageUrl) {
      const img = await this.prisma.image.findUnique({ where: { id: link.previewImageId } });
      if (img) {
        link.previewImageUrl = `/uploads/${img.filename}`;
        needsRecache = true;
      }
    }

    if (needsRecache) {
      await this.redis.setJson(`link:${code}`, link, LINK_CACHE_TTL);
    }

    if (link.expiresAt && new Date(link.expiresAt) < new Date()) {
      await this.redis.del(`link:${code}`);
      throw new GoneException('This link has expired');
    }

    return link;
  }

  async verifyPassword(link: any, password: string): Promise<boolean> {
    if (!link.passwordHash) return true;
    return bcrypt.compare(password, link.passwordHash);
  }

  async checkPasswordRateLimit(ip: string, code: string): Promise<void> {
    const lockKey = `pwlock:${ip}:${code}`;
    const ttl = await this.redis.ttl(lockKey);
    if (ttl > 0) {
      throw new HttpException(
        `Too many failed attempts. Try again in ${Math.ceil(ttl / 60)} minute(s).`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  async recordPasswordFailure(ip: string, code: string): Promise<void> {
    const countKey = `pwfail:${ip}:${code}`;
    const lockKey = `pwlock:${ip}:${code}`;
    const count = await this.redis.incr(countKey);
    if (count === 1) await this.redis.expire(countKey, 86400);
    let secs = 0;
    if (count >= 14) secs = 86400;
    else if (count >= 10) secs = 7200;
    else if (count >= 5)  secs = 900;
    else if (count >= 3)  secs = 60;
    if (secs > 0) await this.redis.set(lockKey, '1', secs);
  }

  async clearPasswordRateLimit(ip: string, code: string): Promise<void> {
    await this.redis.del(`pwfail:${ip}:${code}`);
    await this.redis.del(`pwlock:${ip}:${code}`);
  }

  async recordClick(
    linkId: string,
    ip: string,
    userAgent: string,
    referer: string,
  ) {
    try {
      const geo = geoip.lookup(ip);
      const parser = new UAParser(userAgent);
      const ua = parser.getResult();

      const device = ua.device.type || 'desktop';
      const browser = ua.browser.name || 'Unknown';
      const os = ua.os.name || 'Unknown';

      await Promise.all([
        this.prisma.click.create({
          data: {
            linkId,
            ip,
            country: geo?.country || null,
            city: geo?.city || null,
            device,
            browser,
            os,
            referer: referer ? this.cleanReferer(referer) : null,
            userAgent: userAgent?.substring(0, 500),
          },
        }),
        this.prisma.link.update({
          where: { id: linkId },
          data: { totalClicks: { increment: 1 } },
        }),
      ]);
    } catch (err) {
      this.logger.error('Failed to record click', err);
    }
  }

  private cleanReferer(referer: string): string {
    try {
      const url = new URL(referer);
      return url.hostname;
    } catch {
      return referer.substring(0, 255);
    }
  }
}
