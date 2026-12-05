import { apiClient } from './client';

export interface OutstandingLedger {
  id: string;
  customerId: string;
  storeId: string;
  totalOutstanding: number;
  totalPaid: number;
  lastPaymentAmount: number;
  lastPaymentDate?: string | null;
  creditLimitUsed: number;
  status: 'ACTIVE' | 'INACTIVE' | 'DELETED';
  customer?: { id: string; name: string; customerCode: string; phone: string };
  store?: { id: string; name: string; code: string };
  createdAt: string;
  updatedAt: string;
}

export interface OutstandingQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  customerId?: string;
  storeId?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface OutstandingResponse {
  data: OutstandingLedger[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CustomerOutstandingSummary {
  customer: {
    id: string;
    name: string;
    customerCode: string;
    phone: string;
    creditLimit: number;
  };
  totalOutstandingAcrossStores: number;
  totalPaidAcrossStores: number;
  numberOfStoresWithOutstanding: number;
  ledgers: Array<{
    storeId: string;
    storeName: string;
    storeCode: string;
    totalOutstanding: number;
    totalPaid: number;
    lastPaymentAmount: number;
    lastPaymentDate?: string;
    creditLimitUsed: number;
    status: string;
  }>;
}

export const outstandingApi = {
  getAll: async (params?: OutstandingQueryParams): Promise<OutstandingResponse> => {
    const res = await apiClient.get('/outstanding', { params });
    return res.data;
  },

  getCustomerSummary: async (customerId: string): Promise<CustomerOutstandingSummary> => {
    const res = await apiClient.get(`/outstanding/customer/${customerId}`);
    return res.data.data;
  },

  getById: async (id: string): Promise<OutstandingLedger> => {
    const res = await apiClient.get(`/outstanding/${id}`);
    return res.data.data;
  },
};
