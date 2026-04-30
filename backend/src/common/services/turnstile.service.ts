import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class TurnstileService {
  private readonly logger = new Logger(TurnstileService.name);
  private readonly secret: string | null;

  constructor(config: ConfigService) {
    this.secret = config.get<string>('turnstile.secretKey') || null;
  }

  async verify(token: string, ip?: string): Promise<void> {
    if (!this.secret) return; // CAPTCHA not configured, skip
    if (!token || token === 'bypass') {
      if (!this.secret) return;
      throw new BadRequestException('CAPTCHA verification required');
    }

    try {
      const body = new URLSearchParams({ secret: this.secret, response: token });
      if (ip) body.set('remoteip', ip);

      const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });

      const data = await res.json();
      if (!data.success) {
        this.logger.warn(`Turnstile failed: ${JSON.stringify(data['error-codes'])}`);
        throw new BadRequestException('CAPTCHA verification failed. Please try again.');
      }
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      this.logger.error('Turnstile verify error', err);
      // On network error, allow through (fail-open) to avoid blocking legit users
    }
  }
}
