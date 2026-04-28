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
  @ApiOperation({ summary: 'Get public site configuration (e.g. patreon URL)' })
  async getPublicConfig() {
    const admin = await this.prisma.user.findFirst({
      where: {
        role: 'ADMIN',
        OR: [{ patreonUrl: { not: null } }, { donationUrl: { not: null } }],
      },
      select: { patreonUrl: true, donationUrl: true },
      orderBy: { createdAt: 'asc' },
    });
    return {
      success: true,
      data: {
        patreonUrl: admin?.patreonUrl || null,
        donationUrl: admin?.donationUrl || null,
      },
    };
  }
}
