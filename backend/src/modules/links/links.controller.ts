import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { LinksService } from './links.service';
import { CreateLinkDto } from './dto/create-link.dto';
import { UpdateLinkMetaDto } from './dto/update-link-meta.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('links')
@ApiBearerAuth()
@Controller('links')
export class LinksController {
  constructor(private links: LinksService) {}

  @Post()
  @ApiOperation({ summary: 'Create a short link (3/min rate limit)' })
  async create(@CurrentUser() user: any, @Body() dto: CreateLinkDto) {
    return { success: true, data: await this.links.createLink(user.id, dto, user.role === 'ADMIN') };
  }

  @Get()
  @ApiOperation({ summary: 'List user links' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'tag', required: false })
  async list(
    @CurrentUser() user: any,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('search') search?: string,
    @Query('tag') tag?: string,
  ) {
    const result = await this.links.getLinks(user.id, {
      page,
      limit: Math.min(limit, 100),
      search,
      tag,
    });
    return { success: true, data: result };
  }

  @Get(':id')
  async getOne(@CurrentUser() user: any, @Param('id') id: string) {
    return { success: true, data: await this.links.getLink(user.id, id) };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update link metadata (title, description, image, tags)' })
  async updateMeta(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: UpdateLinkMetaDto,
  ) {
    return { success: true, data: await this.links.updateLinkMeta(user.id, id, dto) };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async delete(@CurrentUser() user: any, @Param('id') id: string) {
    await this.links.deleteLink(user.id, id);
    return { success: true, message: 'Link deleted' };
  }

  @Get(':id/qr')
  @ApiOperation({ summary: 'Generate QR code for link' })
  async qr(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Query('format') format: 'svg' | 'png' = 'png',
  ) {
    const qr = await this.links.generateQR(user.id, id, format);
    return { success: true, data: { qr } };
  }
}
