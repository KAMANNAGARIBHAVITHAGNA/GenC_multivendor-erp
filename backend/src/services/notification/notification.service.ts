import { EventEmitter } from 'events';
import { logger } from '../../config/logger.config';
import { emailService } from './email.service';
import {
  getRegistrationPaymentApprovedTemplate,
  getCustomerDataSyncCompletedTemplate,
  getCustomerDataSyncFailedTemplate,
  getSupportTicketCreatedTemplate,
  getSupportTicketRepliedTemplate,
} from './email.templates';

class NotificationService extends EventEmitter {
  constructor() {
    super();
    this.on('RegistrationPaymentApproved', this.handleRegistrationPaymentApproved.bind(this));
    this.on('CustomerDataSynced', this.handleCustomerDataSynced.bind(this));
    this.on('CustomerDataSyncFailed', this.handleCustomerDataSyncFailed.bind(this));
    this.on('SupportTicketCreated', this.handleSupportTicketCreated.bind(this));
    this.on('SupportTicketReplied', this.handleSupportTicketReplied.bind(this));
  }

  private async handleRegistrationPaymentApproved(payload: any) {
    logger.info(
      `[NotificationService] Registration Payment Approved for Store: ${payload.storeId}`,
    );

    const { subject, html, text } = getRegistrationPaymentApprovedTemplate(payload);
    await emailService.sendAdminNotification(subject, html, text);
  }

  private async handleCustomerDataSynced(payload: any) {
    logger.info(
      `[NotificationService] Customer Data Synced for Store: ${payload.storeId}. Created: ${payload.createdCount}, Updated: ${payload.updatedCount}`,
    );

    const { subject, html, text } = getCustomerDataSyncCompletedTemplate(payload);
    await emailService.sendAdminNotification(subject, html, text);
  }

  private async handleCustomerDataSyncFailed(payload: any) {
    logger.error(
      `[NotificationService] Customer Data Sync Failed for Store: ${payload.storeId}. Reason: ${payload.failureReason}`,
    );

    const { subject, html, text } = getCustomerDataSyncFailedTemplate(payload);
    await emailService.sendAdminNotification(subject, html, text);
  }

  private async handleSupportTicketCreated(payload: any) {
    logger.info(`[NotificationService] Support Ticket Created: ${payload.ticketNumber}`);
    const { subject, html, text } = getSupportTicketCreatedTemplate(payload);
    await emailService.sendAdminNotification(subject, html, text);
  }

  private async handleSupportTicketReplied(payload: any) {
    logger.info(`[NotificationService] Support Ticket Replied: ${payload.ticketNumber}`);
    const { subject, html, text } = getSupportTicketRepliedTemplate(payload);
    await emailService.sendAdminNotification(subject, html, text);
  }
}

export const notificationService = new NotificationService();
