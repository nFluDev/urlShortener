import {
  Injectable,
  ConflictException,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { randomBytes } from 'crypto';

@Injectable()
export class DomainsService {
  constructor(private prisma: PrismaService) {}

  async addDomain(userId: string, domain: string) {
    const normalized = domain.toLowerCase().trim().replace(/^https?:\/\//, '');

    const existing = await this.prisma.domain.findUnique({ where: { domain: normalized } });
    if (existing) {
      if (existing.userId === userId) throw new ConflictException('Domain already added');
      throw new ConflictException('Domain is already registered to another account');
    }

    const verifyToken = `nflu-verify-${randomBytes(16).toString('hex')}`;

    return this.prisma.domain.create({
      data: { userId, domain: normalized, verifyToken },
    });
  }

  async verifyDomain(userId: string, domainId: string) {
    const domainRecord = await this.prisma.domain.findFirst({
      where: { id: domainId, userId },
    });
    if (!domainRecord) throw new NotFoundException('Domain not found');
    if (domainRecord.isVerified) return domainRecord;

    const verified = await this.checkDnsTxt(domainRecord.domain, domainRecord.verifyToken);
    if (!verified) {
      throw new BadRequestException(
        `TXT record not found. Please add: nflu-verify=${domainRecord.verifyToken}`,
      );
    }

    return this.prisma.domain.update({
      where: { id: domainId },
      data: { isVerified: true },
    });
  }

  async getDomains(userId: string) {
    return this.prisma.domain.findMany({
      where: { userId, isActive: true },
      include: { _count: { select: { links: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async removeDomain(userId: string, domainId: string) {
    const domain = await this.prisma.domain.findFirst({ where: { id: domainId, userId } });
    if (!domain) throw new NotFoundException('Domain not found');

    const hasLinks = await this.prisma.link.count({ where: { domainId, isActive: true } });
    if (hasLinks > 0) {
      throw new BadRequestException('Cannot remove domain with active links. Delete the links first.');
    }

    await this.prisma.domain.update({ where: { id: domainId }, data: { isActive: false } });
  }

  private async checkDnsTxt(domain: string, expectedToken: string): Promise<boolean> {
    try {
      const dns = await import('dns').then((m) => m.promises);
      const records = await dns.resolveTxt(domain);
      return records.flat().some((r) => r.includes(expectedToken));
    } catch {
      return false;
    }
  }
}
