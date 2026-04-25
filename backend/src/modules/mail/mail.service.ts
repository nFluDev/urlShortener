import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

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

    await this.send({
      to: email,
      subject: 'Reset your password',
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
          <h2>Reset Your Password</h2>
          <p>Hello ${name},</p>
          <p>You requested a password reset. Click the link below to set a new password:</p>
          <p>
            <a href="${resetUrl}" style="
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
            If the button doesn't work, copy and paste this URL: ${resetUrl}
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
          <h2>Welcome, ${name}!</h2>
          <p>Your account is ready. Start creating short links today.</p>
          <p>
            <a href="${appUrl}/dashboard" style="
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
