import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiConsumes } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { ImagesService } from './images.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('images')
@ApiBearerAuth()
@Controller('images')
export class ImagesController {
  constructor(private images: ImagesService) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload image (max 9 per user, auto WebP 256x256 conversion)' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 100 * 1024 * 1024 },
    }),
  )
  async upload(
    @CurrentUser() user: any,
    @UploadedFile() file: Express.Multer.File,
    @Query('gallery') gallery?: string,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    const isGallery = gallery !== 'false';
    const image = await this.images.uploadImage(user.id, file, isGallery);
    return {
      success: true,
      data: { ...image, url: this.images.getImageUrl(image) },
    };
  }

  @Get()
  async list(@CurrentUser() user: any) {
    const images = await this.images.getUserImages(user.id);
    return {
      success: true,
      data: images.map((img) => ({ ...img, url: this.images.getImageUrl(img) })),
    };
  }

  @Get('previews')
  @ApiOperation({ summary: 'List link preview images (non-gallery, max 100)' })
  async listPreviews(@CurrentUser() user: any) {
    const images = await this.images.getUserPreviewImages(user.id);
    return {
      success: true,
      data: images.map((img) => ({ ...img, url: this.images.getImageUrl(img) })),
    };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async delete(@CurrentUser() user: any, @Param('id') id: string) {
    await this.images.deleteImage(user.id, id);
    return { success: true, message: 'Image removed' };
  }
}
