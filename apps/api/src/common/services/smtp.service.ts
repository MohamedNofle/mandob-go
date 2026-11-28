import { Injectable, Logger } from '@nestjs/common';
import nodemailer from 'nodemailer';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

@Injectable()
export class SmtpService {
  private readonly logger = new Logger(SmtpService.name);

  async send(message: MailMessage): Promise<boolean> {
    const host = process.env.SMTP_HOST;
    if (!host) {
      this.logger.warn(`SMTP not configured; skipping mail to ${message.to}`);
      return false;
    }

    const port = Number(process.env.SMTP_PORT ?? 587);
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;
    const user = process.env.SMTP_USER || undefined;
    const pass = process.env.SMTP_PASS || undefined;
    const from = process.env.SMTP_FROM ?? 'no-reply@mandob.local';

    try {
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure,
        auth: user ? { user, pass } : undefined,
      });
      await transporter.sendMail({
        from,
        to: message.to,
        subject: message.subject,
        text: message.text,
      });
      return true;
    } catch (error) {
      this.logger.error(`SMTP delivery failed: ${(error as Error).message}`);
      return false;
    }
  }
}
