import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { MailService } from '../mail/mail.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { createHash, randomBytes, randomInt } from 'crypto';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private mail: MailService,
    private redis: RedisService,
    private config: ConfigService,
  ) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        bio: true,
        avatarId: true,
        role: true,
        isEmailVerified: true,
        patreonUrl: true,
        donationUrl: true,
        donateLinks: true,
        createdAt: true,
        lastLoginAt: true,
        _count: { select: { links: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    let avatarUrl: string | null = null;
    if (user.avatarId) {
      const img = await this.prisma.image.findFirst({ where: { id: user.avatarId, userId } });
      if (img) avatarUrl = `/uploads/${img.filename}`;
    }

    return { ...user, avatarUrl };
  }

  async getPublicProfile(username: string) {
    const user = await this.prisma.user.findUnique({
      where: { username: username.toLowerCase(), isActive: true },
      select: {
        id: true,
        username: true,
        displayName: true,
        bio: true,
        avatarId: true,
        patreonUrl: true,
        donationUrl: true,
        createdAt: true,
        _count: { select: { links: { where: { isActive: true } } } },
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const data: Record<string, any> = {};
    if (dto.displayName !== undefined) data.displayName = dto.displayName;
    if (dto.bio !== undefined) data.bio = dto.bio;
    if (dto.avatarId !== undefined) data.avatarId = dto.avatarId;
    if (dto.patreonUrl !== undefined) data.patreonUrl = dto.patreonUrl;
    if (dto.donationUrl !== undefined) data.donationUrl = dto.donationUrl;
    if (dto.donateLinks !== undefined) data.donateLinks = dto.donateLinks;

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        bio: true,
        avatarId: true,
        patreonUrl: true,
        donationUrl: true,
        donateLinks: true,
        isEmailVerified: true,
      },
    });

    let avatarUrl: string | null = null;
    if (updated.avatarId) {
      const img = await this.prisma.image.findFirst({ where: { id: updated.avatarId, userId } });
      if (img) avatarUrl = `/uploads/${img.filename}`;
    }

    return { ...updated, avatarUrl };
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.passwordHash) throw new BadRequestException('Cannot change password for OAuth accounts');

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Current password is incorrect');

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    await this.invalidateAllSessions(userId);
  }

  private async invalidateAllSessions(userId: string): Promise<void> {
    const raw = this.config.get<string>('jwt.expiresIn', '24h');
    const ttl = this.parseJwtExpiry(raw);
    await this.redis.set(`passwd_changed:${userId}`, Math.floor(Date.now() / 1000).toString(), ttl);
  }

  private parseJwtExpiry(value: string): number {
    const m = value.match(/^(\d+)([smhd]?)$/);
    if (!m) return 86400;
    const n = parseInt(m[1], 10);
    const u = m[2];
    if (u === 's') return n;
    if (u === 'm') return n * 60;
    if (u === 'h') return n * 3600;
    if (u === 'd') return n * 86400;
    return n;
  }

  async initiateEmailChange(userId: string, newEmail: string) {
    const normalized = newEmail.toLowerCase();

    const existing = await this.prisma.user.findUnique({ where: { email: normalized } });
    if (existing) throw new ConflictException('Email already in use');

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    await this.prisma.emailVerification.deleteMany({
      where: { userId, type: { in: ['email_change_old', 'email_change_new'] }, usedAt: null },
    });

    const code = String(randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await this.prisma.emailVerification.create({
      data: { userId, type: 'email_change_old', code, newEmail: normalized, expiresAt },
    });

    await this.mail.sendEmailChangeCode(user.email, user.displayName || user.username, code, true);
  }

  async verifyOldEmailCode(userId: string, code: string) {
    const verification = await this.prisma.emailVerification.findFirst({
      where: {
        userId,
        type: 'email_change_old',
        code,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!verification || !verification.newEmail) throw new BadRequestException('Invalid or expired code');

    await this.prisma.emailVerification.update({
      where: { id: verification.id },
      data: { usedAt: new Date() },
    });

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const newCode = String(randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await this.prisma.emailVerification.create({
      data: { userId, type: 'email_change_new', code: newCode, newEmail: verification.newEmail, expiresAt },
    });

    await this.mail.sendEmailChangeCode(verification.newEmail, user.displayName || user.username, newCode, false);

    return { newEmail: verification.newEmail };
  }

  async verifyNewEmailCode(userId: string, code: string) {
    const verification = await this.prisma.emailVerification.findFirst({
      where: {
        userId,
        type: 'email_change_new',
        code,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!verification || !verification.newEmail) throw new BadRequestException('Invalid or expired code');

    const existing = await this.prisma.user.findUnique({ where: { email: verification.newEmail } });
    if (existing) throw new ConflictException('Email already in use');

    await this.prisma.$transaction([
      this.prisma.emailVerification.update({
        where: { id: verification.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: { email: verification.newEmail },
      }),
    ]);

    return { email: verification.newEmail };
  }

  async createApiKey(userId: string, name: string) {
    const count = await this.prisma.apiKey.count({ where: { userId, isActive: true } });
    if (count >= 10) throw new ForbiddenException('Maximum API keys reached');

    const rawKey = `sk_${randomBytes(24).toString('base64url')}`;
    const keyHash = createHash('sha256').update(rawKey).digest('hex');
    const prefix = rawKey.substring(0, 12);

    const key = await this.prisma.apiKey.create({
      data: { userId, name, keyHash, prefix },
    });

    return { ...key, key: rawKey };
  }

  async getApiKeys(userId: string) {
    return this.prisma.apiKey.findMany({
      where: { userId, isActive: true },
      select: { id: true, name: true, prefix: true, lastUsedAt: true, createdAt: true, usageCount: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async revokeApiKey(userId: string, keyId: string) {
    const key = await this.prisma.apiKey.findFirst({ where: { id: keyId, userId } });
    if (!key) throw new NotFoundException('API key not found');

    await this.prisma.apiKey.update({ where: { id: keyId }, data: { isActive: false } });
  }

  async deleteAccount(userId: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { isActive: false } });
  }
}
