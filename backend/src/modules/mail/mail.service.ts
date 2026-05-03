import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: config.get('smtp.host'),
      port: config.get<number>('smtp.port'),
      secure: config.get<boolean>('smtp.secure'),
      auth: {
        user: config.get('smtp.user'),
        pass: config.get('smtp.pass'),
      },
    });
  }

  async sendPasswordReset(email: string, name: string, token: string) {
    const appUrl = this.config.get<string>('appUrl');
    const resetUrl = `${appUrl}/reset-password?token=${token}`;
    const safeUrl = esc(resetUrl);

    await this.send({
      to: email,
      subject: 'Reset your password',
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
          <h2>Reset Your Password</h2>
          <p>Hello ${esc(name)},</p>
          <p>You requested a password reset. Click the link below to set a new password:</p>
          <p>
            <a href="${safeUrl}" style="
              display: inline-block;
              padding: 12px 24px;
              background: #6366f1;
              color: white;
              text-decoration: none;
              border-radius: 6px;
            ">Reset Password</a>
          </p>
          <p>This link expires in 1 hour.</p>
          <p>If you didn't request this, please ignore this email.</p>
          <hr />
          <p style="color: #666; font-size: 12px;">
            If the button doesn't work, copy and paste this URL: ${safeUrl}
          </p>
        </div>
      `,
    });
  }

  async sendWelcome(email: string, name: string) {
    const appUrl = this.config.get<string>('appUrl');
    await this.send({
      to: email,
      subject: `Welcome to ${this.config.get('appName')}!`,
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
          <h2>Welcome, ${esc(name)}!</h2>
          <p>Your account is ready. Start creating short links today.</p>
          <p>
            <a href="${esc(appUrl)}/dashboard" style="
              display: inline-block;
              padding: 12px 24px;
              background: #6366f1;
              color: white;
              text-decoration: none;
              border-radius: 6px;
            ">Go to Dashboard</a>
          </p>
        </div>
      `,
    });
  }

  async sendEmailVerification(email: string, name: string, code: string) {
    const appName = this.config.get<string>('appName');
    await this.send({
      to: email,
      subject: `Verify your email — ${appName}`,
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
          <h2>Verify Your Email</h2>
          <p>Hello ${esc(name)},</p>
          <p>Enter the following code to verify your email address:</p>
          <div style="text-align: center; margin: 24px 0;">
            <span style="
              display: inline-block;
              font-size: 36px;
              font-weight: bold;
              letter-spacing: 8px;
              padding: 16px 32px;
              background: #1e1b4b;
              color: #a5b4fc;
              border-radius: 8px;
              font-family: monospace;
            ">${esc(code)}</span>
          </div>
          <p style="color: #666; font-size: 13px;">This code expires in 24 hours. If you didn't create an account, ignore this email.</p>
        </div>
      `,
    });
  }

  async sendEmailChangeCode(email: string, name: string, code: string, isOldEmail: boolean) {
    const appName = this.config.get<string>('appName');
    const subject = isOldEmail
      ? `Confirm email change — ${appName}`
      : `Verify your new email — ${appName}`;
    const body = isOldEmail
      ? `Enter this code to confirm you want to change your email address:`
      : `Enter this code to verify your new email address:`;

    await this.send({
      to: email,
      subject,
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
          <h2>${isOldEmail ? 'Confirm Email Change' : 'Verify New Email'}</h2>
          <p>Hello ${esc(name)},</p>
          <p>${body}</p>
          <div style="text-align: center; margin: 24px 0;">
            <span style="
              display: inline-block;
              font-size: 36px;
              font-weight: bold;
              letter-spacing: 8px;
              padding: 16px 32px;
              background: #1e1b4b;
              color: #a5b4fc;
              border-radius: 8px;
              font-family: monospace;
            ">${esc(code)}</span>
          </div>
          <p style="color: #666; font-size: 13px;">This code expires in 15 minutes. If you didn't request this, ignore this email.</p>
        </div>
      `,
    });
  }

  private async send(options: { to: string; subject: string; html: string }) {
    try {
      await this.transporter.sendMail({
        from: this.config.get('smtp.from'),
        ...options,
      });
    } catch (err) {
      this.logger.error(`Failed to send email to ${options.to}`, err);
    }
  }
}
