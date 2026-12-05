import { PaymentMethod } from '@prisma/client';

export interface CreatePaymentInput {
  customerId: string;
  storeId: string;
  customerOutstandingId?: string;
  orderId?: string;
  amount: number;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  remarks?: string;
}

export interface GetPaymentsQuery {
  page?: string | number;
  limit?: string | number;
  searchPaymentNumber?: string;
  searchCustomerName?: string;
  searchStoreName?: string;
  customerId?: string;
  storeId?: string;
  paymentMethod?: string;
  sortBy?: 'paymentDate' | 'amount' | 'paymentNumber';
  sortOrder?: 'asc' | 'desc';
}
