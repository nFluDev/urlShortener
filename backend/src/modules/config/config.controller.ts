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
    const admin = await this.prisma.user.findFirst({
      where: { role: 'ADMIN' },
      select: { donateLinks: true },
      orderBy: { createdAt: 'asc' },
    });

    let donateLinks: string[] = [];
    if (admin?.donateLinks) {
      try { donateLinks = JSON.parse(admin.donateLinks); } catch {}
    }

    return {
      success: true,
      data: { donateLinks },
    };
  }
}
