import { apiClient } from './client';

export interface PaymentRecord {
  id: string;
  paymentNumber: string;
  customerId: string;
  storeId: string;
  customerOutstandingId: string;
  orderId?: string | null;
  amount: number;
  paymentMethod: 'CASH' | 'UPI' | 'CARD' | 'CREDIT' | 'BANK_TRANSFER';
  referenceNumber?: string | null;
  remarks?: string | null;
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  receivedBy?: string | null;
  customer?: { id: string; name: string; customerCode: string };
  store?: { id: string; name: string; code: string };
  createdAt: string;
  updatedAt: string;
}

export interface PaymentQueryParams {
  page?: number;
  limit?: number;
  searchPaymentNumber?: string;
  customerId?: string;
  storeId?: string;
  orderId?: string;
  paymentMethod?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaymentsResponse {
  data: PaymentRecord[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreatePaymentInput {
  customerId: string;
  storeId: string;
  customerOutstandingId?: string;
  orderId?: string;
  amount: number;
  paymentMethod: string;
  referenceNumber?: string;
  remarks?: string;
}

export const paymentsApi = {
  getAll: async (params?: PaymentQueryParams): Promise<PaymentsResponse> => {
    const res = await apiClient.get('/payments', { params });
    return res.data;
  },

  getById: async (id: string): Promise<PaymentRecord> => {
    const res = await apiClient.get(`/payments/${id}`);
    return res.data.data;
  },

  create: async (data: CreatePaymentInput): Promise<PaymentRecord> => {
    const res = await apiClient.post('/payments', data);
    return res.data.data;
  },
};
