export const ROLES = {
  ADMIN: 'ADMIN',
  VENDOR_MANAGER: 'VENDOR_MANAGER',
  STORE_MANAGER: 'STORE_MANAGER',
  CUSTOMER: 'CUSTOMER',
} as const;

export const ORDER_STATUSES = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  CONFIRMED: 'CONFIRMED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;

export const PAYMENT_STATUSES = {
  UNPAID: 'UNPAID',
  PARTIALLY_PAID: 'PARTIALLY_PAID',
  PAID: 'PAID',
} as const;

export const PAYMENT_METHODS = {
  CASH: 'Cash',
  UPI: 'UPI',
  CARD: 'Card',
  BANK_TRANSFER: 'Bank Transfer',
  CREDIT: 'Store Credit / Ledger',
  CREDIT_CARD: 'Credit Card',
  OUTSTANDING: 'Outstanding',
} as const;

export const STATUS_COLORS: Record<
  string,
  { bg: string; text: string; border: string; dot: string }
> = {
  ACTIVE: {
    bg: 'bg-emerald-50 text-emerald-700 border-emerald-200/60',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
  },
  PAID: {
    bg: 'bg-emerald-50 text-emerald-700 border-emerald-200/60',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
  },
  COMPLETED: {
    bg: 'bg-emerald-50 text-emerald-700 border-emerald-200/60',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
  },
  CONFIRMED: {
    bg: 'bg-indigo-50 text-indigo-700 border-indigo-200/60',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
    dot: 'bg-indigo-500',
  },
  SYNCED: {
    bg: 'bg-emerald-50 text-emerald-700 border-emerald-200/60',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
  },
  PENDING: {
    bg: 'bg-amber-50 text-amber-700 border-amber-200/60',
    text: 'text-amber-700',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
  },
  PROCESSING: {
    bg: 'bg-sky-50 text-sky-700 border-sky-200/60',
    text: 'text-sky-700',
    border: 'border-sky-200',
    dot: 'bg-sky-500',
  },
  PARTIALLY_PAID: {
    bg: 'bg-amber-50 text-amber-700 border-amber-200/60',
    text: 'text-amber-700',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
  },
  UNPAID: {
    bg: 'bg-rose-50 text-rose-700 border-rose-200/60',
    text: 'text-rose-700',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
  },
  INACTIVE: {
    bg: 'bg-stone-100 text-stone-600 border-stone-200',
    text: 'text-stone-600',
    border: 'border-stone-200',
    dot: 'bg-stone-400',
  },
  CANCELLED: {
    bg: 'bg-rose-50 text-rose-700 border-rose-200/60',
    text: 'text-rose-700',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
  },
  FAILED: {
    bg: 'bg-rose-50 text-rose-700 border-rose-200/60',
    text: 'text-rose-700',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
  },
  DELETED: {
    bg: 'bg-stone-100 text-stone-500 border-stone-200',
    text: 'text-stone-500',
    border: 'border-stone-200',
    dot: 'bg-stone-400',
  },
  OPEN: {
    bg: 'bg-blue-50 text-blue-700 border-blue-200/60',
    text: 'text-blue-700',
    border: 'border-blue-200',
    dot: 'bg-blue-500',
  },
  IN_PROGRESS: {
    bg: 'bg-indigo-50 text-indigo-700 border-indigo-200/60',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
    dot: 'bg-indigo-500',
  },
  RESOLVED: {
    bg: 'bg-emerald-50 text-emerald-700 border-emerald-200/60',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
  },
  CLOSED: {
    bg: 'bg-stone-100 text-stone-600 border-stone-200',
    text: 'text-stone-600',
    border: 'border-stone-200',
    dot: 'bg-stone-400',
  },
  REOPENED: {
    bg: 'bg-orange-50 text-orange-700 border-orange-200/60',
    text: 'text-orange-700',
    border: 'border-orange-200',
    dot: 'bg-orange-500',
  },
  URGENT: {
    bg: 'bg-red-50 text-red-700 border-red-200/60',
    text: 'text-red-700',
    border: 'border-red-200',
    dot: 'bg-red-500',
  },
  HIGH: {
    bg: 'bg-orange-50 text-orange-700 border-orange-200/60',
    text: 'text-orange-700',
    border: 'border-orange-200',
    dot: 'bg-orange-500',
  },
  MEDIUM: {
    bg: 'bg-amber-50 text-amber-700 border-amber-200/60',
    text: 'text-amber-700',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
  },
  LOW: {
    bg: 'bg-slate-50 text-slate-700 border-slate-200/60',
    text: 'text-slate-700',
    border: 'border-slate-200',
    dot: 'bg-slate-400',
  },
};
