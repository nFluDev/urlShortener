import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getUsers(options: {
    page: number;
    limit: number;
    search?: string;
    role?: string;
    active?: boolean;
  }) {
    const { page = 1, limit = 20, search, role, active } = options;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { username: { contains: search, mode: 'insensitive' } },
        { displayName: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (role) where.role = role;
    if (active !== undefined) where.isActive = active;

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          username: true,
          displayName: true,
          role: true,
          isActive: true,
          createdAt: true,
          lastLoginAt: true,
          _count: { select: { links: true } },
          bannedUser: {
            where: { isActive: true },
            select: { id: true, reason: true, expiresAt: true, createdAt: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return { users, total, page, limit, pages: Math.ceil(total / limit) };
  }

  async banUser(
    adminId: string,
    userId: string,
    reason?: string,
    expiresAt?: Date,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (user.role === 'ADMIN') throw new ForbiddenException('Cannot ban an admin');

    await this.prisma.ban.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    });

    return this.prisma.ban.create({
      data: { userId, issuedById: adminId, reason, expiresAt, isActive: true },
    });
  }

  async unbanUser(adminId: string, userId: string) {
    const result = await this.prisma.ban.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    });
    if (result.count === 0) throw new NotFoundException('No active ban found for this user');
  }

  async deleteLink(adminId: string, linkId: string) {
    const link = await this.prisma.link.findUnique({ where: { id: linkId } });
    if (!link) throw new NotFoundException('Link not found');

    await this.prisma.link.update({ where: { id: linkId }, data: { isActive: false } });
  }

  async setUserLimits(
    userId: string,
    limits: { dailyLinkLimit?: number; monthlyLinkLimit?: number; yearlyLinkLimit?: number },
  ) {
    return this.prisma.user.update({ where: { id: userId }, data: limits });
  }

  async promoteToAdmin(userId: string) {
    return this.prisma.user.update({ where: { id: userId }, data: { role: 'ADMIN' } });
  }

  async demoteFromAdmin(adminId: string, userId: string) {
    if (adminId === userId) throw new BadRequestException('Cannot demote yourself');
    return this.prisma.user.update({ where: { id: userId }, data: { role: 'USER' } });
  }

  async getUserStats(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        role: true,
        isActive: true,
        isEmailVerified: true,
        googleId: true,
        githubId: true,
        createdAt: true,
        lastLoginAt: true,
        _count: { select: { links: true, images: true, apiKeys: true } },
        bannedUser: {
          where: { isActive: true },
          select: { reason: true, expiresAt: true, createdAt: true },
        },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const [linkAgg, activeLinkCount] = await Promise.all([
      this.prisma.link.aggregate({
        where: { userId },
        _sum: { totalClicks: true },
        _count: true,
      }),
      this.prisma.link.count({ where: { userId, isActive: true } }),
    ]);

    return {
      ...user,
      totalLinks: linkAgg._count,
      activeLinks: activeLinkCount,
      totalClicks: linkAgg._sum.totalClicks ?? 0,
    };
  }

  async deleteUser(adminId: string, userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (user.role === 'ADMIN') throw new ForbiddenException('Cannot delete an admin user');
    if (adminId === userId) throw new BadRequestException('Cannot delete yourself');

    await this.prisma.user.delete({ where: { id: userId } });
  }

  async getAllLinks(options: { page: number; limit: number; search?: string; userId?: string }) {
    const { page = 1, limit = 20, search, userId } = options;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (search) {
      where.OR = [
        { shortCode: { contains: search } },
        { customAlias: { contains: search } },
        { originalUrl: { contains: search, mode: 'insensitive' } },
        { title: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (userId) where.userId = userId;

    const [links, total] = await Promise.all([
      this.prisma.link.findMany({
        where,
        include: {
          user: { select: { id: true, username: true, email: true } },
          domain: { select: { domain: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.link.count({ where }),
    ]);

    return { links, total, page, limit, pages: Math.ceil(total / limit) };
  }
}
