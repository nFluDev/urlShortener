import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import { RedisService } from '../../../redis/redis.service';
import { Request } from 'express';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private prisma: PrismaService,
    private redis: RedisService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => req?.cookies?.['access_token'],
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('jwt.secret'),
    });
  }

  async validate(payload: { sub: string; email: string; role: string; jti?: string; iat?: number }) {
    // Fast Redis blacklist check before hitting the DB
    if (payload.jti) {
      const revoked = await this.redis.get(`jwt:bl:${payload.jti}`);
      if (revoked) throw new UnauthorizedException('Token has been revoked');
    }

    // Reject tokens issued before the last password change/reset
    if (payload.iat) {
      const changedAt = await this.redis.get(`passwd_changed:${payload.sub}`);
      if (changedAt && payload.iat < parseInt(changedAt, 10)) {
        throw new UnauthorizedException('Session invalidated. Please log in again.');
      }
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        role: true,
        isActive: true,
        avatarId: true,
        bannedUser: {
          where: { isActive: true },
          select: { id: true, expiresAt: true },
        },
      },
    });

    if (!user) throw new UnauthorizedException('User not found');
    if (!user.isActive) throw new UnauthorizedException('Account is disabled');

    const activeBan = user.bannedUser.find(
      (b) => !b.expiresAt || b.expiresAt > new Date(),
    );
    if (activeBan) throw new UnauthorizedException('Account is banned');

    return user;
  }
}
