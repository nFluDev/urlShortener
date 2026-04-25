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
import { join, extname } from 'path';
import { mkdirSync, existsSync } from 'fs';
import * as sharp from 'sharp';

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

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

  async uploadImage(
    userId: string,
    file: Express.Multer.File,
  ) {
    const maxPerUser = this.config.get<number>('uploads.maxImagesPerUser', 7);

    if (!ALLOWED_MIME.includes(file.mimetype)) {
      throw new BadRequestException('Invalid file type. Allowed: JPEG, PNG, WebP, GIF');
    }

    const hash = createHash('sha256').update(file.buffer).digest('hex');

    const existing = await this.prisma.image.findUnique({
      where: { userId_hash: { userId, hash } },
    });

    if (existing) {
      if (!existing.isActive) {
        await this.prisma.image.update({ where: { id: existing.id }, data: { isActive: true } });
      }
      return existing;
    }

    const activeCount = await this.prisma.image.count({ where: { userId, isActive: true } });
    if (activeCount >= maxPerUser) {
      throw new ForbiddenException(`Maximum of ${maxPerUser} images allowed per user`);
    }

    const userDir = join(this.uploadsDir, userId);
    if (!existsSync(userDir)) mkdirSync(userDir, { recursive: true });

    const filename = `${hash}.webp`;
    const filepath = join(userDir, filename);

    const metadata = await sharp(file.buffer).metadata();

    await sharp(file.buffer)
      .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(filepath);

    const { size: fileSize } = require('fs').statSync(filepath);

    const image = await this.prisma.image.create({
      data: {
        userId,
        filename: `${userId}/${filename}`,
        hash,
        size: fileSize,
        mimeType: 'image/webp',
        width: metadata.width,
        height: metadata.height,
      },
    });

    return image;
  }

  async getUserImages(userId: string) {
    return this.prisma.image.findMany({
      where: { userId, isActive: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteImage(userId: string, imageId: string) {
    const image = await this.prisma.image.findFirst({ where: { id: imageId, userId } });
    if (!image) throw new NotFoundException('Image not found');

    await this.prisma.image.update({ where: { id: imageId }, data: { isActive: false } });
  }

  getImageUrl(image: any): string {
    const appUrl = this.config.get<string>('appUrl');
    return `${appUrl}/uploads/${image.filename}`;
  }
}
