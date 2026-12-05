import type { Customer } from '../api/customers.api';

/**
 * Formats a date into "05 November 2026" format (day, full month name, 4-digit year).
 */
export function formatBillDate(dateInput?: string | Date | null): string {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

/**
 * Normalizes a phone number for WhatsApp wa.me links.
 * Strips all non-digit characters. If the number is a 10-digit Indian phone number,
 * prefixes country code 91.
 */
export function normalizeWhatsAppPhone(phone?: string | null): string {
  if (!phone) return '';
  const cleanDigits = phone.replace(/[^0-9]/g, '');
  if (cleanDigits.length === 10) {
    return `91${cleanDigits}`;
  }
  return cleanDigits;
}

/**
 * Validates whether a phone number is acceptable for WhatsApp messaging.
 * Requires 10 to 15 digits once stripped of non-digit characters.
 */
export function isValidWhatsAppPhone(phone?: string | null): boolean {
  if (!phone || !phone.trim()) return false;
  const cleanDigits = phone.replace(/[^0-9]/g, '');
  return cleanDigits.length >= 10 && cleanDigits.length <= 15;
}

/**
 * Formats a currency amount without trailing zero decimals if integer (e.g. ₹2,500).
 */
export function formatCurrencyForReminder(amount: number): string {
  if (isNaN(amount)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export interface GenerateMessageParams {
  customerName: string;
  storeName: string;
  amount: number;
  billDate?: string | Date | null;
}

/**
 * Generates the WhatsApp Debt Recovery reminder message according to specification.
 *
 * Example:
 * Hello Rahul,
 *
 * This is a payment reminder from ABC Store.
 *
 * Our records indicate that you have an outstanding payment of ₹2,500.
 *
 * Bill Date: 05 November 2026
 *
 * Kindly clear the pending amount at your earliest convenience.
 *
 * Thank you for shopping with us!
 *
 * ABC Store
 */
export function generateWhatsAppReminderMessage({
  customerName,
  storeName,
  amount,
  billDate,
}: GenerateMessageParams): string {
  const formattedAmount = formatCurrencyForReminder(amount);
  const formattedDate = formatBillDate(billDate);

  const lines: string[] = [
    `Hello ${customerName},`,
    `This is a payment reminder from ${storeName}.`,
    `Our records indicate that you have an outstanding payment of ${formattedAmount}.`,
  ];

  if (formattedDate) {
    lines.push(`Bill Date: ${formattedDate}`);
  }

  lines.push('Kindly clear the pending amount at your earliest convenience.');
  lines.push('Thank you for shopping with us!');
  lines.push(storeName);

  return lines.join('\n\n');
}

/**
 * Creates the standard WhatsApp click-to-chat URL:
 * https://wa.me/<phone_number>?text=<encoded_message>
 */
export function buildWhatsAppClickToChatUrl(phone: string, message: string): string {
  const normalized = normalizeWhatsAppPhone(phone);
  const encodedText = encodeURIComponent(message);
  return `https://wa.me/${normalized}?text=${encodedText}`;
}

export interface WhatsAppReminderDetails {
  customerName: string;
  customerPhone: string;
  normalizedPhone: string;
  isValidPhone: boolean;
  phoneValidationMessage?: string;
  storeName: string;
  storeId?: string | null;
  outstandingBalance: number;
  billDate?: string | null;
  formattedBillDate: string;
  message: string;
  whatsappUrl: string;
}

export interface PrepareWhatsAppReminderOptions {
  storeName?: string | null;
  storeId?: string | null;
  outstanding?: number;
  billDate?: string | Date | null;
}

/**
 * Prepares the complete WhatsApp reminder payload for a given Customer entity.
 */
export function prepareWhatsAppReminder(
  customer: Customer,
  options?: PrepareWhatsAppReminderOptions,
): WhatsAppReminderDetails {
  const customerName = customer.name?.trim() || 'Customer';
  const rawPhone = customer.phone?.trim() || '';
  const isValid = isValidWhatsAppPhone(rawPhone);
  const normalizedPhone = normalizeWhatsAppPhone(rawPhone);

  // Determine store name and outstanding balance
  let storeName = options?.storeName?.trim();
  let outstanding = options?.outstanding;

  if (outstanding === undefined) {
    // If specific store was passed, look for it in customer outstandings
    if (options?.storeId && customer.outstandings) {
      const match = customer.outstandings.find((o) => o.storeId === options.storeId);
      outstanding = match?.totalOutstanding ?? 0;
      if (!storeName && match?.store?.name) {
        storeName = match.store.name;
      }
    } else if (customer.outstandings && customer.outstandings.length > 0) {
      // Default to total outstanding across stores or the first store with outstanding
      const storeWithOutstanding = customer.outstandings.find((o) => (o.totalOutstanding || 0) > 0);
      outstanding = customer.outstandings.reduce((sum, o) => sum + (o.totalOutstanding || 0), 0);
      if (!storeName && storeWithOutstanding?.store?.name) {
        storeName = storeWithOutstanding.store.name;
      }
    } else {
      outstanding = 0;
    }
  }

  if (!storeName) {
    storeName = 'GenC ERP';
  }

  // Bill date
  const billDate = options?.billDate ?? customer.lastBilledDate ?? null;
  const billDateString = billDate ? (typeof billDate === 'string' ? billDate : billDate.toISOString()) : null;
  const formattedBillDate = formatBillDate(billDate);

  const message = generateWhatsAppReminderMessage({
    customerName,
    storeName,
    amount: Math.max(0, outstanding),
    billDate,
  });

  const whatsappUrl = isValid ? buildWhatsAppClickToChatUrl(rawPhone, message) : '';

  let phoneValidationMessage: string | undefined;
  if (!rawPhone) {
    phoneValidationMessage = 'Customer phone number is missing.';
  } else if (!isValid) {
    phoneValidationMessage = 'Customer phone number is invalid (must contain 10 to 15 digits).';
  }

  return {
    customerName,
    customerPhone: rawPhone,
    normalizedPhone,
    isValidPhone: isValid,
    phoneValidationMessage,
    storeName,
    storeId: options?.storeId,
    outstandingBalance: outstanding,
    billDate: billDateString,
    formattedBillDate,
    message,
    whatsappUrl,
  };
}
