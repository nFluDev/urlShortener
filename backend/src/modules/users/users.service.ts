import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { createHash, randomBytes } from 'crypto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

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
        patreonUrl: true,
        donationUrl: true,
        createdAt: true,
        lastLoginAt: true,
        _count: { select: { links: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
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
    return this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        bio: true,
        avatarId: true,
        patreonUrl: true,
        donationUrl: true,
      },
    });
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
      select: { id: true, name: true, prefix: true, lastUsedAt: true, createdAt: true },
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
