import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { createHash } from 'crypto';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const apiKey =
      request.headers['x-api-key'] ||
      request.query['api_key'];

    if (!apiKey) {
      throw new UnauthorizedException('API key required');
    }

    const keyHash = createHash('sha256').update(apiKey).digest('hex');

    const key = await this.prisma.apiKey.findFirst({
      where: { keyHash, isActive: true },
      include: { user: true },
    });

    if (!key) {
      throw new UnauthorizedException('Invalid API key');
    }

    if (!key.user.isActive) {
      throw new UnauthorizedException('Account is disabled');
    }

    await this.prisma.apiKey.update({
      where: { id: key.id },
      data: { lastUsedAt: new Date(), usageCount: { increment: 1 } },
    });

    request.user = key.user;
    return true;
  }
}
