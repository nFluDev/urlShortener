import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as https from 'https';

@Injectable()
export class TurnstileService {
  private readonly logger = new Logger(TurnstileService.name);
  private readonly secret: string | null;

  constructor(config: ConfigService) {
    this.secret = config.get<string>('turnstile.secretKey') || null;
  }

  async verify(token: string, ip?: string): Promise<void> {
    if (!this.secret) return;
    if (!token || token === 'bypass') {
      throw new BadRequestException('CAPTCHA verification required');
    }

    try {
      const params = new URLSearchParams({ secret: this.secret, response: token });
      if (ip) params.set('remoteip', ip);
      const body = params.toString();

      const data = await new Promise<any>((resolve, reject) => {
        const req = https.request(
          {
            hostname: 'challenges.cloudflare.com',
            path: '/turnstile/v0/siteverify',
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              'Content-Length': Buffer.byteLength(body),
            },
          },
          (res) => {
            let raw = '';
            res.on('data', (chunk) => (raw += chunk));
            res.on('end', () => {
              try { resolve(JSON.parse(raw)); }
              catch { reject(new Error('Bad JSON from Turnstile')); }
            });
          },
        );
        req.on('error', reject);
        req.write(body);
        req.end();
      });

      if (!data.success) {
        this.logger.warn(`Turnstile rejected: ${JSON.stringify(data['error-codes'])}`);
        throw new BadRequestException('CAPTCHA verification failed. Please try again.');
      }
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      this.logger.error('Turnstile network error (fail-closed)', err);
      throw new BadRequestException('CAPTCHA verification unavailable. Please try again.');
    }
  }
}
