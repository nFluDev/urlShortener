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
import { TurnstileService } from '../../common/services/turnstile.service';
import { IsString, IsOptional } from 'class-validator';

const BOT_PATTERNS = ['bot', 'spider', 'crawler', 'facebookexternalhit', 'twitterbot', 'slackbot',
  'discordbot', 'whatsapp', 'telegram', 'linkedinbot', 'pinterest', 'embedly', 'quora', 'prerender'];

function isBot(ua: string): boolean {
  const lower = ua.toLowerCase();
  return BOT_PATTERNS.some((p) => lower.includes(p));
}

function buildOgPage(link: any, shortUrl: string): string {
  const title = link.title || 'Shared Link';
  const desc = link.description || '';
  const baseUrl = shortUrl.replace(/\/[^/]+$/, '');
  const img = link.previewImageUrl ? `${baseUrl}${link.previewImageUrl}` : '';
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;');
  const isSafeUrl = (url: string) => /^https?:\/\//i.test(url);
  // For password-protected links bots see OG tags but destination stays hidden.
  // Use JS redirect (not meta-refresh) — bots don't run JS, so they read OG tags.
  // meta-refresh causes Discord/Telegram to follow the redirect and lose the preview.
  const destination = (link.passwordHash || !isSafeUrl(link.originalUrl)) ? null : link.originalUrl;
  return `<!DOCTYPE html><html><head><meta charset="UTF-8">
<title>${esc(title)}</title>
<meta property="og:type" content="website"/>
<meta property="og:url" content="${esc(shortUrl)}"/>
<meta property="og:title" content="${esc(title)}"/>
${desc ? `<meta property="og:description" content="${esc(desc)}"/>` : ''}
${img ? `<meta property="og:image" content="${esc(img)}"/>
<meta property="og:image:type" content="image/webp"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>` : ''}
<meta name="twitter:card" content="${img ? 'summary_large_image' : 'summary'}"/>
<meta name="twitter:title" content="${esc(title)}"/>
${desc ? `<meta name="twitter:description" content="${esc(desc)}"/>` : ''}
${img ? `<meta name="twitter:image" content="${esc(img)}"/>` : ''}
</head><body>
<a href="${esc(destination || shortUrl)}">${esc(title)}</a>
${destination ? `<script>window.location.replace(${JSON.stringify(destination)})</script>` : ''}
</body></html>`;
}

class VerifyPasswordDto {
  @IsString()
  password: string;

  @IsOptional()
  @IsString()
  cfTurnstileToken?: string;
}

@ApiTags('redirect')
@Controller()
export class RedirectController {
  constructor(
    private redirect: RedirectService,
    private turnstile: TurnstileService,
  ) {}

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

    const proto = String(req.headers['x-forwarded-proto'] || 'https');
    const host = String(req.headers['host'] || '');
    const userAgent = req.headers['user-agent'] || '';
    const shortUrl = `${proto}://${host}/${code}`;

    // Serve OG preview to crawlers BEFORE password check.
    // This lets Discord/Telegram/WhatsApp show proper cards for protected links.
    if ((link.title || link.description || link.previewImageUrl) && isBot(userAgent)) {
      return res.status(200).type('html').send(buildOgPage(link, shortUrl));
    }

    // Password gate for real users
    if (link.passwordHash) {
      if (!password) {
        return res.redirect(302, `${proto}://${host}/pw?code=${code}`);
      }
      const valid = await this.redirect.verifyPassword(link, password);
      if (!valid) {
        return res.redirect(302, `${proto}://${host}/pw?code=${code}&error=wrong`);
      }
    }

    const ip =
      (req.headers['cf-connecting-ip'] as string) ||
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip;
    const referer = req.headers['referer'] || req.headers['referrer'] || '';

    setImmediate(() => this.redirect.recordClick(link.id, ip, userAgent, String(referer)));

    return res.redirect(301, link.originalUrl);
  }

  @Public()
  @Post('redirect/:code/verify')
  @HttpCode(HttpStatus.OK)
  async verifyLinkPassword(
    @Param('code') code: string,
    @Body() dto: VerifyPasswordDto,
    @Req() req: Request,
  ) {
    const ip =
      (req.headers['cf-connecting-ip'] as string) ||
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip;

    await this.redirect.checkPasswordRateLimit(ip, code);
    await this.turnstile.verify(dto.cfTurnstileToken || '', ip);

    const link = await this.redirect.resolveCode(code);

    if (!link.passwordHash) {
      return { success: true, url: link.originalUrl };
    }

    const valid = await this.redirect.verifyPassword(link, dto.password);
    if (!valid) {
      await this.redirect.recordPasswordFailure(ip, code);
      throw new UnauthorizedException('Incorrect password');
    }

    await this.redirect.clearPasswordRateLimit(ip, code);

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
