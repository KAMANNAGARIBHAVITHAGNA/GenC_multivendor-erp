import React, { useState, useMemo } from 'react';
import { Customer } from '@/api/customers.api';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/utils/formatters';
import {
  prepareWhatsAppReminder,
  PrepareWhatsAppReminderOptions,
} from '@/utils/whatsapp';
import {
  MessageCircle,
  ExternalLink,
  AlertTriangle,
  User,
  Phone,
  Store as StoreIcon,
  Calendar,
  CreditCard,
  Copy,
  Check,
} from 'lucide-react';

export interface WhatsAppReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer | null;
  storeName?: string | null;
  storeId?: string | null;
  outstandingBalance?: number;
  billDate?: string | Date | null;
}

export const WhatsAppReminderModal: React.FC<WhatsAppReminderModalProps> = ({
  isOpen,
  onClose,
  customer,
  storeName,
  storeId,
  outstandingBalance,
  billDate,
}) => {
  const [copied, setCopied] = useState(false);

  const options: PrepareWhatsAppReminderOptions = useMemo(
    () => ({
      storeName,
      storeId,
      outstanding: outstandingBalance,
      billDate,
    }),
    [storeName, storeId, outstandingBalance, billDate],
  );

  const reminder = useMemo(() => {
    if (!customer) return null;
    return prepareWhatsAppReminder(customer, options);
  }, [customer, options]);

  if (!isOpen || !customer || !reminder) {
    return null;
  }

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(reminder.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleOpenChat = () => {
    if (!reminder.isValidPhone || !reminder.whatsappUrl) return;
    window.open(reminder.whatsappUrl, '_blank', 'noopener,noreferrer');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Send Payment Reminder"
      description="Review customer details and message template before sending."
      maxWidth="md"
    >
      <div className="space-y-4">
        {/* Customer & Debt Summary Card - Fully Responsive */}
        <div className="bg-stone-50 border border-stone-200/90 rounded-xl p-3 sm:p-4 space-y-2.5 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2">
            <span className="flex items-center gap-1.5 text-stone-500 font-medium shrink-0">
              <User className="w-3.5 h-3.5 text-stone-400 shrink-0" /> Customer Name:
            </span>
            <span className="font-semibold text-stone-900 break-words">{reminder.customerName}</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2">
            <span className="flex items-center gap-1.5 text-stone-500 font-medium shrink-0">
              <Phone className="w-3.5 h-3.5 text-stone-400 shrink-0" /> Phone Number:
            </span>
            <span className="font-mono text-stone-800 font-medium break-all">
              {reminder.customerPhone || <span className="text-stone-400 italic">Not provided</span>}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2">
            <span className="flex items-center gap-1.5 text-stone-500 font-medium shrink-0">
              <StoreIcon className="w-3.5 h-3.5 text-stone-400 shrink-0" /> Store Name:
            </span>
            <span className="font-medium text-stone-800 break-words">{reminder.storeName}</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 pt-1.5 border-t border-stone-200">
            <span className="flex items-center gap-1.5 text-amber-700 font-semibold shrink-0">
              <CreditCard className="w-3.5 h-3.5 text-amber-600 shrink-0" /> Outstanding Balance:
            </span>
            <span className="font-mono font-bold text-amber-700 text-sm">
              {formatCurrency(reminder.outstandingBalance)}
            </span>
          </div>

          {reminder.formattedBillDate && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2">
              <span className="flex items-center gap-1.5 text-stone-500 font-medium shrink-0">
                <Calendar className="w-3.5 h-3.5 text-stone-400 shrink-0" /> Bill Date:
              </span>
              <span className="font-medium text-stone-700">{reminder.formattedBillDate}</span>
            </div>
          )}
        </div>

        {/* Phone Validation Feedback */}
        {!reminder.isValidPhone && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-800">
            <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Invalid Phone Number</p>
              <p className="text-rose-700 mt-0.5 leading-relaxed">
                {reminder.phoneValidationMessage ||
                  'The phone number must be a valid 10 to 15 digit mobile number to send reminders.'}
              </p>
            </div>
          </div>
        )}

        {/* Message Preview */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> Generated Reminder Message
            </label>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="text-[11px] text-stone-500 hover:text-stone-800 flex items-center gap-1 px-2 py-0.5 rounded hover:bg-stone-100 transition-colors"
              title="Copy message to clipboard"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" /> Copy text
                </>
              )}
            </button>
          </div>

          <div className="relative rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3 sm:p-4 font-sans text-xs text-stone-800 shadow-xs max-h-52 sm:max-h-64 overflow-y-auto">
            <div className="whitespace-pre-line leading-relaxed break-words selection:bg-emerald-200">
              {reminder.message}
            </div>
          </div>
          <p className="text-[11px] text-stone-400 mt-1.5 leading-normal">
            Note: This message will be prefilled in your messaging app. You must review and send it manually.
          </p>
        </div>

        {/* Modal Actions - Thumb-friendly responsive layout */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2 sm:gap-2.5 pt-3 border-t border-stone-200/80">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleOpenChat}
            disabled={!reminder.isValidPhone}
            leftIcon={<MessageCircle className="w-3.5 h-3.5" />}
            rightIcon={<ExternalLink className="w-3 h-3 ml-0.5 opacity-80" />}
            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700/30 shadow-xs"
          >
            Open Chat
          </Button>
        </div>
      </div>
    </Modal>
  );
};
