import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { createHash } from 'crypto';
import { join } from 'path';
import { mkdirSync, existsSync } from 'fs';
import * as sharp from 'sharp';

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const AVATAR_SIZE = 256;
const PREVIEW_WIDTH = 900;
const PREVIEW_HEIGHT = 472;

@Injectable()
export class ImagesService {
  private readonly logger = new Logger(ImagesService.name);
  private readonly uploadsDir: string;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    this.uploadsDir = config.get<string>('uploads.dir', './uploads');
    if (!existsSync(this.uploadsDir)) {
      mkdirSync(this.uploadsDir, { recursive: true });
    }
  }

  async uploadImage(userId: string, file: Express.Multer.File, isGallery = true) {
    const maxGallery = this.config.get<number>('uploads.maxImagesPerUser', 9);
    const maxPreview = this.config.get<number>('uploads.maxPreviewImagesPerUser', 120);

    if (!ALLOWED_MIME.includes(file.mimetype)) {
      throw new BadRequestException('Invalid file type. Allowed: JPEG, PNG, WebP, GIF');
    }

    const hash = createHash('sha256').update(file.buffer).digest('hex');

    const existing = await this.prisma.image.findUnique({
      where: { userId_hash: { userId, hash } },
    });

    if (existing) {
      // Re-write file to disk if it was lost (e.g. container rebuild without volume)
      const existingFilepath = join(this.uploadsDir, existing.filename);
      if (!existsSync(existingFilepath)) {
        const userDir = join(this.uploadsDir, userId);
        if (!existsSync(userDir)) mkdirSync(userDir, { recursive: true });
        const sp = sharp(file.buffer).rotate();
        if (isGallery) {
          sp.resize({ width: AVATAR_SIZE, height: AVATAR_SIZE, fit: 'cover', withoutEnlargement: true });
        } else {
          sp.resize({ width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT, fit: 'inside', withoutEnlargement: true });
        }
        await sp.webp({ quality: 85 }).toFile(existingFilepath);
      }
      // Update record if inactive or if gallery category changed
      if (!existing.isActive || existing.isGallery !== isGallery) {
        if (!existing.isActive) {
          // Check limit only when re-activating (net +1 to target category)
          const limit = isGallery ? maxGallery : maxPreview;
          const activeCount = await this.prisma.image.count({
            where: { userId, isActive: true, isGallery },
          });
          if (activeCount >= limit) {
            throw new ForbiddenException(`Maximum of ${limit} ${isGallery ? 'profile' : 'preview'} images reached. Delete one first.`);
          }
        }
        await this.prisma.image.update({
          where: { id: existing.id },
          data: { isActive: true, isGallery },
        });
      }
      return existing;
    }

    const limit = isGallery ? maxGallery : maxPreview;
    const activeCount = await this.prisma.image.count({
      where: { userId, isActive: true, isGallery },
    });
    if (activeCount >= limit) {
      throw new ForbiddenException(`Maximum of ${limit} ${isGallery ? 'profile' : 'preview'} images allowed per user`);
    }

    const userDir = join(this.uploadsDir, userId);
    if (!existsSync(userDir)) mkdirSync(userDir, { recursive: true });

    const filename = `${hash}.webp`;
    const filepath = join(userDir, filename);

    const sharpPipeline = sharp(file.buffer).rotate();
    if (isGallery) {
      sharpPipeline.resize({ width: AVATAR_SIZE, height: AVATAR_SIZE, fit: 'cover', withoutEnlargement: true });
    } else {
      sharpPipeline.resize({ width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT, fit: 'inside', withoutEnlargement: true });
    }
    await sharpPipeline.webp({ quality: 85 }).toFile(filepath);

    const { size: fileSize } = require('fs').statSync(filepath);

    const image = await this.prisma.image.create({
      data: {
        userId,
        filename: `${userId}/${filename}`,
        hash,
        size: fileSize,
        mimeType: 'image/webp',
        width: isGallery ? AVATAR_SIZE : PREVIEW_WIDTH,
        height: isGallery ? AVATAR_SIZE : PREVIEW_HEIGHT,
        isGallery,
      },
    });

    return image;
  }

  async getUserImages(userId: string) {
    return this.prisma.image.findMany({
      where: { userId, isActive: true, isGallery: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getUserPreviewImages(userId: string) {
    return this.prisma.image.findMany({
      where: { userId, isActive: true, isGallery: false },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteImage(userId: string, imageId: string) {
    const image = await this.prisma.image.findFirst({ where: { id: imageId, userId } });
    if (!image) throw new NotFoundException('Image not found');

    await this.prisma.image.update({ where: { id: imageId }, data: { isActive: false } });

    await this.prisma.user.updateMany({
      where: { id: userId, avatarId: imageId },
      data: { avatarId: null },
    });
  }

  getImageUrl(image: any): string {
    return `/uploads/${image.filename}`;
  }
}
