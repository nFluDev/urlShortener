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
    const maxPerUser = this.config.get<number>('uploads.maxImagesPerUser', 9);

    if (!ALLOWED_MIME.includes(file.mimetype)) {
      throw new BadRequestException('Invalid file type. Allowed: JPEG, PNG, WebP, GIF');
    }

    const hash = createHash('sha256').update(file.buffer).digest('hex');

    const existing = await this.prisma.image.findUnique({
      where: { userId_hash: { userId, hash } },
    });

    if (existing) {
      if (!existing.isActive) {
        if (isGallery) {
          const activeCount = await this.prisma.image.count({
            where: { userId, isActive: true, isGallery: true },
          });
          if (activeCount >= maxPerUser) {
            throw new ForbiddenException(`Maximum of ${maxPerUser} images reached. Delete one first.`);
          }
        }
        await this.prisma.image.update({
          where: { id: existing.id },
          data: { isActive: true, isGallery },
        });
      }
      return existing;
    }

    if (isGallery) {
      const activeCount = await this.prisma.image.count({
        where: { userId, isActive: true, isGallery: true },
      });
      if (activeCount >= maxPerUser) {
        throw new ForbiddenException(`Maximum of ${maxPerUser} images allowed per user`);
      }
    }

    const userDir = join(this.uploadsDir, userId);
    if (!existsSync(userDir)) mkdirSync(userDir, { recursive: true });

    const filename = `${hash}.webp`;
    const filepath = join(userDir, filename);

    await sharp(file.buffer)
      .resize({ width: AVATAR_SIZE, height: AVATAR_SIZE, fit: 'cover', withoutEnlargement: true })
      .webp({ quality: 85 })
      .toFile(filepath);

    const { size: fileSize } = require('fs').statSync(filepath);

    const image = await this.prisma.image.create({
      data: {
        userId,
        filename: `${userId}/${filename}`,
        hash,
        size: fileSize,
        mimeType: 'image/webp',
        width: AVATAR_SIZE,
        height: AVATAR_SIZE,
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
