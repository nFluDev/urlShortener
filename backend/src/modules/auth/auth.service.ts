import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
  BadRequestException,
  Logger,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { RedisService } from '../../redis/redis.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcrypt';
import { randomBytes, randomInt, randomUUID } from 'crypto';

const RESERVED_USERNAMES = [
  'admin', 'root', 'system', 'api', 'support', 'help', 'billing',
  'login', 'register', 'dashboard', 'settings', 'profile', 'about',
  'contact', 'terms', 'privacy', 'docs', 'uploads', 'static', 'assets',
  'null', 'undefined', 'true', 'false', 'me', 'u', 'p',
];

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
    private mail: MailService,
    private redis: RedisService,
  ) {}

  private async checkBruteForce(key: string): Promise<void> {
    const ttl = await this.redis.ttl(`lock:${key}`);
    if (ttl > 0) {
      throw new HttpException(
        `Too many failed attempts. Try again in ${Math.ceil(ttl / 60)} minute(s).`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private getLockSecs(count: number): number {
    if (count >= 14) return 86400;
    if (count >= 10) return 7200;
    if (count >= 5)  return 900;
    if (count >= 3)  return 60;
    return 0;
  }

  private async recordFailure(key: string): Promise<void> {
    const countKey = `fail:${key}`;
    const lockKey = `lock:${key}`;
    const count = await this.redis.incr(countKey);
    if (count === 1) await this.redis.expire(countKey, 86400);
    const lockSecs = this.getLockSecs(count);
    if (lockSecs > 0) {
      await this.redis.set(lockKey, '1', lockSecs);
    }
  }

  private async clearBruteForce(key: string): Promise<void> {
    await this.redis.del(`fail:${key}`);
    await this.redis.del(`lock:${key}`);
  }

  async register(dto: RegisterDto) {
    const username = dto.username.toLowerCase();

    if (RESERVED_USERNAMES.includes(username)) {
      throw new BadRequestException('This username is reserved');
    }

    const existingEmail = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (existingEmail) throw new ConflictException('This email or username is already registered');

    const existingUsername = await this.prisma.user.findUnique({ where: { username } });
    if (existingUsername) throw new ConflictException('This email or username is already registered');

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        username,
        passwordHash,
        displayName: dto.displayName || dto.username,
        isEmailVerified: false,
      },
    });

    await this.createAndSendVerification(user.id, user.email, user.displayName || user.username);

    return { pending: true, email: user.email };
  }

  private async createAndSendVerification(userId: string, email: string, name: string) {
    await this.prisma.emailVerification.deleteMany({
      where: { userId, type: 'register', usedAt: null },
    });

    const code = String(randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 24 * 3600000);

    await this.prisma.emailVerification.create({
      data: { userId, type: 'register', code, expiresAt },
    });

    await this.mail.sendEmailVerification(email, name, code);
  }

  async verifyEmail(email: string, code: string, ip?: string) {
    const rlKey = `verifyemail:${ip || email}`;
    if (ip) await this.checkBruteForce(rlKey);

    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) throw new BadRequestException('Invalid verification');

    if (user.isEmailVerified) {
      const token = this.signToken(user.id, user.email, user.role);
      return { user: this.sanitizeUser(user), token };
    }

    const verification = await this.prisma.emailVerification.findFirst({
      where: {
        userId: user.id,
        type: 'register',
        code,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!verification) {
      if (ip) await this.recordFailure(rlKey);
      throw new BadRequestException('Invalid or expired code');
    }
    if (ip) await this.clearBruteForce(rlKey);

    await this.prisma.$transaction([
      this.prisma.emailVerification.update({
        where: { id: verification.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.user.update({
        where: { id: user.id },
        data: { isEmailVerified: true },
      }),
    ]);

    await this.mail.sendWelcome(user.email, user.displayName || user.username).catch(() => {});

    const token = this.signToken(user.id, user.email, user.role);
    return { user: this.sanitizeUser({ ...user, isEmailVerified: true }), token };
  }

  async resendVerification(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user || user.isEmailVerified) return;
    await this.createAndSendVerification(user.id, user.email, user.displayName || user.username);
  }

  async login(dto: LoginDto, ip?: string) {
    const rlKey = `login:${ip || 'unknown'}`;
    if (ip) await this.checkBruteForce(rlKey);

    const isEmail = dto.identifier.includes('@');
    const user = await this.prisma.user.findFirst({
      where: isEmail
        ? { email: dto.identifier.toLowerCase() }
        : { username: dto.identifier.toLowerCase() },
      include: {
        bannedUser: { where: { isActive: true }, select: { id: true, expiresAt: true, reason: true } },
      },
    });

    if (!user || !user.passwordHash) {
      if (ip) await this.recordFailure(rlKey);
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      if (ip) await this.recordFailure(rlKey);
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) throw new UnauthorizedException('Account is disabled');

    if (!user.isEmailVerified) {
      throw new UnauthorizedException('EMAIL_NOT_VERIFIED');
    }

    const activeBan = user.bannedUser.find(
      (b) => !b.expiresAt || b.expiresAt > new Date(),
    );
    if (activeBan) {
      throw new UnauthorizedException(
        `Account is banned${activeBan.reason ? `: ${activeBan.reason}` : ''}`,
      );
    }

    if (ip) await this.clearBruteForce(rlKey);
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    const token = this.signToken(user.id, user.email, user.role);
    return { user: this.sanitizeUser(user), token };
  }

  async handleGoogleOAuth(profile: any) {
    return this.handleOAuth({ googleId: profile.googleId }, profile);
  }

  async handleGithubOAuth(profile: any) {
    return this.handleOAuth({ githubId: profile.githubId }, profile);
  }

  private async handleOAuth(
    providerQuery: { googleId?: string; githubId?: string },
    profile: { email: string; displayName?: string; googleId?: string; githubId?: string; username?: string },
  ) {
    let user = await this.prisma.user.findFirst({ where: providerQuery });

    if (!user) {
      user = await this.prisma.user.findUnique({ where: { email: profile.email } });

      if (user) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: { ...providerQuery, isEmailVerified: true },
        });
      } else {
        const baseUsername = (profile.username || profile.email.split('@')[0])
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '');

        let username = baseUsername;
        let suffix = 0;
        while (await this.prisma.user.findUnique({ where: { username } })) {
          suffix++;
          username = `${baseUsername}${suffix}`;
        }

        user = await this.prisma.user.create({
          data: {
            email: profile.email,
            username,
            displayName: profile.displayName || username,
            isEmailVerified: true,
            ...providerQuery,
          },
        });
      }
    }

    if (!user.isActive) throw new UnauthorizedException('Account is disabled');

    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    return this.signToken(user.id, user.email, user.role);
  }

  async forgotPassword(email: string) {
    // Per-email rate limit: max 5 per hour — silent to avoid enumeration
    const rlKey = `pw_reset:${email.toLowerCase()}`;
    const attempts = await this.redis.incr(rlKey);
    if (attempts === 1) await this.redis.expire(rlKey, 3600);
    if (attempts > 5) return;

    const user = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) return;

    await this.prisma.passwordReset.deleteMany({
      where: { userId: user.id, usedAt: null },
    });

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 3600000);

    await this.prisma.passwordReset.create({
      data: { userId: user.id, token, expiresAt },
    });

    await this.mail.sendPasswordReset(user.email, user.displayName || user.username, token);
  }

  async resetPassword(token: string, newPassword: string) {
    const reset = await this.prisma.passwordReset.findUnique({ where: { token } });

    if (!reset || reset.usedAt || reset.expiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await this.prisma.user.update({
      where: { id: reset.userId },
      data: { passwordHash },
    });

    await this.prisma.passwordReset.update({
      where: { id: reset.id },
      data: { usedAt: new Date() },
    });

    await this.invalidateAllSessions(reset.userId);
  }

  async invalidateAllSessions(userId: string): Promise<void> {
    const jwtExpiresIn = this.config.get<string>('jwt.expiresIn', '24h');
    const ttlSeconds = this.parseExpiresIn(jwtExpiresIn);
    await this.redis.set(`passwd_changed:${userId}`, Math.floor(Date.now() / 1000).toString(), ttlSeconds);
  }

  private parseExpiresIn(value: string): number {
    const match = value.match(/^(\d+)([smhd]?)$/);
    if (!match) return 86400;
    const n = parseInt(match[1], 10);
    const unit = match[2];
    if (unit === 's') return n;
    if (unit === 'm') return n * 60;
    if (unit === 'h') return n * 3600;
    if (unit === 'd') return n * 86400;
    return n;
  }

  signToken(userId: string, email: string, role: string): string {
    const jti = randomUUID();
    return this.jwt.sign(
      { sub: userId, email, role, jti },
      {
        secret: this.config.get<string>('jwt.secret'),
        expiresIn: this.config.get<string>('jwt.expiresIn'),
      },
    );
  }

  async revokeToken(jti: string, exp: number): Promise<void> {
    const remaining = Math.max(0, exp - Math.floor(Date.now() / 1000));
    if (remaining > 0) {
      await this.redis.set(`jwt:bl:${jti}`, '1', remaining);
    }
  }

  private sanitizeUser(user: any) {
    const { passwordHash, googleId, githubId, appleId, bannedUser, ...safe } = user;
    return safe;
  }
}
