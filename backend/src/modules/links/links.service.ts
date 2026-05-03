import {
  Injectable,
  ConflictException,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { ConfigService } from '@nestjs/config';
import { CreateLinkDto } from './dto/create-link.dto';
import { UpdateLinkMetaDto } from './dto/update-link-meta.dto';
import { nanoid } from 'nanoid';
import * as bcrypt from 'bcrypt';
import * as QRCode from 'qrcode';

const LINK_CACHE_TTL = 3600;
const RATE_LIMIT_WINDOW = 60;
const RATE_LIMIT_MAX = 3;

@Injectable()
export class LinksService {
  private readonly logger = new Logger(LinksService.name);

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private config: ConfigService,
  ) {}

  private readonly PRIVATE_IP = /^(localhost$|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|::1$|fd[0-9a-f]{2}:)/i;

  private assertSafeUrl(url: string): void {
    let hostname: string;
    try {
      hostname = new URL(url).hostname;
    } catch {
      throw new BadRequestException('Invalid URL');
    }
    if (this.PRIVATE_IP.test(hostname)) {
      throw new BadRequestException('URLs pointing to private or internal network addresses are not allowed');
    }
  }

  async createLink(userId: string, dto: CreateLinkDto, isAdmin = false) {
    await this.checkRateLimit(userId);

    if (!/^https?:\/\//i.test(dto.originalUrl)) {
      throw new BadRequestException('Only http and https URLs are allowed');
    }

    this.assertSafeUrl(dto.originalUrl);

    // Custom alias allowed for admins (any domain) or any user with a custom domain
    if (dto.customAlias && !isAdmin && !dto.domainId) {
      dto = { ...dto, customAlias: undefined };
    }

    if (dto.customAlias) {
      const existing = await this.prisma.link.findUnique({
        where: { customAlias: dto.customAlias },
      });
      if (existing) throw new ConflictException('This alias is already taken');
    }

    let expiresAt: Date | undefined;
    if (dto.expiresAt) {
      expiresAt = new Date(dto.expiresAt);
    } else if (dto.expireAfterSeconds) {
      expiresAt = new Date(Date.now() + dto.expireAfterSeconds * 1000);
    }

    let passwordHash: string | undefined;
    if (dto.password) {
      passwordHash = await bcrypt.hash(dto.password, 12);
    }

    const shortCode = await this.generateUniqueCode();

    if (dto.previewImageId) {
      const img = await this.prisma.image.findFirst({
        where: { id: dto.previewImageId, userId, isActive: true },
      });
      if (!img) throw new BadRequestException('Invalid previewImageId');
    }

    if (dto.domainId) {
      const domain = await this.prisma.domain.findFirst({
        where: { id: dto.domainId, userId, isActive: true, isVerified: true },
      });
      if (!domain) throw new BadRequestException('Invalid or unverified domain');
    }

    const link = await this.prisma.link.create({
      data: {
        userId,
        originalUrl: dto.originalUrl,
        shortCode,
        customAlias: dto.customAlias,
        domainId: dto.domainId,
        title: dto.title,
        description: dto.description,
        previewImageId: dto.previewImageId,
        tags: dto.tags || [],
        expiresAt,
        passwordHash,
      },
      include: { domain: { select: { domain: true } } },
    });

    await this.cacheLink(link);
    return this.formatLink(link);
  }

  async getLinks(
    userId: string,
    options: { page: number; limit: number; search?: string; tag?: string },
  ) {
    const { page = 1, limit = 20, search, tag } = options;
    const skip = (page - 1) * limit;

    const where: any = { userId, isActive: true };
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { originalUrl: { contains: search, mode: 'insensitive' } },
        { shortCode: { contains: search, mode: 'insensitive' } },
        { customAlias: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (tag) where.tags = { has: tag };

    const [links, total] = await Promise.all([
      this.prisma.link.findMany({
        where,
        include: { domain: { select: { domain: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.link.count({ where }),
    ]);

    return {
      links: links.map((l) => this.formatLink(l)),
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  }

  async getLink(userId: string, linkId: string) {
    const link = await this.prisma.link.findFirst({
      where: { id: linkId, userId },
      include: { domain: { select: { domain: true } } },
    });
    if (!link) throw new NotFoundException('Link not found');
    return this.formatLink(link);
  }

  async updateLinkMeta(userId: string, linkId: string, dto: UpdateLinkMetaDto) {
    const link = await this.prisma.link.findFirst({ where: { id: linkId, userId } });
    if (!link) throw new NotFoundException('Link not found');

    if (dto.previewImageId) {
      const img = await this.prisma.image.findFirst({
        where: { id: dto.previewImageId, userId, isActive: true },
      });
      if (!img) throw new BadRequestException('Invalid previewImageId');
    }

    const updated = await this.prisma.link.update({
      where: { id: linkId },
      data: dto,
      include: { domain: { select: { domain: true } } },
    });

    await this.redis.del(`link:${link.shortCode}`);
    if (link.customAlias) await this.redis.del(`link:${link.customAlias}`);
    await this.cacheLink(updated);

    return this.formatLink(updated);
  }

  async deleteLink(userId: string, linkId: string) {
    const link = await this.prisma.link.findFirst({ where: { id: linkId, userId } });
    if (!link) throw new NotFoundException('Link not found');

    await this.prisma.link.delete({ where: { id: linkId } });
    await this.redis.del(`link:${link.shortCode}`);
    if (link.customAlias) await this.redis.del(`link:${link.customAlias}`);
  }

  async generateQR(userId: string, linkId: string, format: 'svg' | 'png' = 'png') {
    const link = await this.prisma.link.findFirst({ where: { id: linkId, userId } });
    if (!link) throw new NotFoundException('Link not found');

    const url = this.getLinkUrl(link);
    const opts: any = { errorCorrectionLevel: 'M', margin: 2 };

    if (format === 'svg') {
      return QRCode.toString(url, { ...opts, type: 'svg' });
    }
    return QRCode.toDataURL(url, opts);
  }

  private async generateUniqueCode(): Promise<string> {
    for (let i = 0; i < 10; i++) {
      const code = nanoid(8);
      const exists = await this.prisma.link.findUnique({ where: { shortCode: code } });
      if (!exists) return code;
    }
    throw new Error('Failed to generate unique short code');
  }

  private async checkRateLimit(userId: string) {
    const key = `rl:link_create:${userId}`;
    const count = await this.redis.incr(key);
    if (count === 1) await this.redis.expire(key, RATE_LIMIT_WINDOW);
    if (count > RATE_LIMIT_MAX) {
      const ttl = await this.redis.ttl(key);
      throw new ForbiddenException(`Rate limit exceeded. Try again in ${ttl} seconds`);
    }
  }

  private async cacheLink(link: any) {
    const data = JSON.stringify(link);
    await this.redis.set(`link:${link.shortCode}`, data, LINK_CACHE_TTL);
    if (link.customAlias) {
      await this.redis.set(`link:${link.customAlias}`, data, LINK_CACHE_TTL);
    }
  }

  getLinkUrl(link: any): string {
    const appUrl = this.config.get<string>('appUrl');
    if (link.domain?.domain) {
      const code = link.customAlias || link.shortCode;
      return `https://${link.domain.domain}/${code}`;
    }
    const code = link.customAlias || link.shortCode;
    return `${appUrl}/${code}`;
  }

  private formatLink(link: any) {
    const { passwordHash, ...safe } = link;
    return {
      ...safe,
      shortUrl: this.getLinkUrl(safe),
      hasPassword: !!passwordHash,
    };
  }
}
