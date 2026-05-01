import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PrismaService } from '../../prisma/prisma.service';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('config')
@Controller('config')
export class ConfigController {
  constructor(private prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Get public site configuration' })
  async getPublicConfig() {
    let donateLinks: string[] = [];

    try {
      const admin = await this.prisma.user.findFirst({
        where: { role: 'ADMIN' },
        select: { donateLinks: true },
        orderBy: { createdAt: 'asc' },
      });

      if (admin?.donateLinks) {
        try { donateLinks = JSON.parse(admin.donateLinks); } catch {}
      }
    } catch {
      // donateLinks column may not exist yet — try legacy fields only
      try {
        const admin = await this.prisma.user.findFirst({
          where: { role: 'ADMIN' },
          select: { patreonUrl: true, donationUrl: true },
          orderBy: { createdAt: 'asc' },
        });
        if (admin?.patreonUrl) donateLinks.push(admin.patreonUrl);
        else if (admin?.donationUrl) donateLinks.push(admin.donationUrl);
      } catch {}
    }

    return { success: true, data: { donateLinks } };
  }
}
