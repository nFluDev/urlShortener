import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
  Body,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { RedirectService } from './redirect.service';
import { Public } from '../../common/decorators/public.decorator';
import { IsString } from 'class-validator';

class VerifyPasswordDto {
  @IsString()
  password: string;
}

@ApiTags('redirect')
@Controller()
export class RedirectController {
  constructor(private redirect: RedirectService) {}

  @Public()
  @Get(':code')
  @ApiOperation({ summary: 'Redirect to original URL' })
  async redirectLink(
    @Param('code') code: string,
    @Query('p') password: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const link = await this.redirect.resolveCode(code);

    if (link.passwordHash) {
      if (!password) {
        return res.status(401).json({
          success: false,
          passwordRequired: true,
          message: 'This link is password protected',
        });
      }
      const valid = await this.redirect.verifyPassword(link, password);
      if (!valid) {
        return res.status(401).json({
          success: false,
          passwordRequired: true,
          message: 'Incorrect password',
        });
      }
    }

    const ip =
      (req.headers['cf-connecting-ip'] as string) ||
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip;

    const userAgent = req.headers['user-agent'] || '';
    const referer = req.headers['referer'] || req.headers['referrer'] || '';

    setImmediate(() => this.redirect.recordClick(link.id, ip, userAgent, String(referer)));

    return res.redirect(301, link.originalUrl);
  }

  @Public()
  @Post('api/redirect/:code/verify')
  @HttpCode(HttpStatus.OK)
  async verifyLinkPassword(
    @Param('code') code: string,
    @Body() dto: VerifyPasswordDto,
    @Req() req: Request,
  ) {
    const link = await this.redirect.resolveCode(code);

    if (!link.passwordHash) {
      return { success: true, url: link.originalUrl };
    }

    const valid = await this.redirect.verifyPassword(link, dto.password);
    if (!valid) throw new UnauthorizedException('Incorrect password');

    const ip =
      (req.headers['cf-connecting-ip'] as string) ||
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip;

    setImmediate(() =>
      this.redirect.recordClick(
        link.id,
        ip,
        req.headers['user-agent'] || '',
        String(req.headers['referer'] || ''),
      ),
    );

    return { success: true, url: link.originalUrl };
  }
}
