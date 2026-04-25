import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { DomainsService } from './domains.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { IsString, IsFQDN, IsNotEmpty } from 'class-validator';

class AddDomainDto {
  @IsString()
  @IsNotEmpty()
  domain: string;
}

@ApiTags('domains')
@ApiBearerAuth()
@Controller('domains')
export class DomainsController {
  constructor(private domains: DomainsService) {}

  @Get()
  async list(@CurrentUser() user: any) {
    return { success: true, data: await this.domains.getDomains(user.id) };
  }

  @Post()
  @ApiOperation({ summary: 'Add a custom domain' })
  async add(@CurrentUser() user: any, @Body() dto: AddDomainDto) {
    return { success: true, data: await this.domains.addDomain(user.id, dto.domain) };
  }

  @Post(':id/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify domain DNS ownership' })
  async verify(@CurrentUser() user: any, @Param('id') id: string) {
    return { success: true, data: await this.domains.verifyDomain(user.id, id) };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@CurrentUser() user: any, @Param('id') id: string) {
    await this.domains.removeDomain(user.id, id);
    return { success: true, message: 'Domain removed' };
  }
}
