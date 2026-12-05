import { logger } from '../../config/logger.config';
import { EmailProvider, SMTPEmailProvider } from './email.provider';

class EmailService {
  private provider: EmailProvider | null = null;
  private adminEmail: string | undefined;

  constructor() {
    this.adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL;
    this.initializeProvider();
  }

  private initializeProvider() {
    if (!process.env.SMTP_HOST) {
      logger.warn(
        '[EmailService] SMTP_HOST is not configured. Email notifications will be skipped safely.',
      );
      return;
    }

    if (!this.adminEmail) {
      logger.warn('[EmailService] ADMIN_NOTIFICATION_EMAIL is not configured.');
    }

    // Abstract provider configuration so it can be replaced with SES, SendGrid, etc. later
    this.provider = new SMTPEmailProvider();
  }

  public async sendAdminNotification(subject: string, html: string, text: string): Promise<void> {
    if (!this.provider) {
      logger.warn(`[EmailService] Provider not initialized. Skipped sending email: ${subject}`);
      return;
    }

    if (!this.adminEmail) {
      logger.warn(
        `[EmailService] ADMIN_NOTIFICATION_EMAIL not set. Skipped sending email: ${subject}`,
      );
      return;
    }

    try {
      await this.provider.sendEmail({
        to: this.adminEmail,
        subject,
        html,
        text,
      });
    } catch (error: any) {
      // Must NOT throw back to caller to prevent failing business transactions
      logger.error(
        `[EmailService] Failed to send email to ${this.adminEmail}. Error: ${error.message}`,
      );
    }
  }
}

export const emailService = new EmailService();
