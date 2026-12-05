import { apiClient } from './client';

export interface Customer {
  id: string;
  customerCode: string;
  name: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  creditLimit: number;
  type: 'RETAIL' | 'WHOLESALE';
  status: 'ACTIVE' | 'INACTIVE' | 'DELETED';
  lastBilledDate?: string | null;
  outstandings?: Array<{
    id: string;
    storeId: string;
    totalOutstanding: number;
    totalPaid: number;
    store?: { id: string; name: string; code: string };
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  type?: string;
  city?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CustomersResponse {
  data: Customer[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const customersApi = {
  getAll: async (params?: CustomerQueryParams): Promise<CustomersResponse> => {
    const res = await apiClient.get('/customers', { params });
    return res.data;
  },

  getById: async (id: string): Promise<Customer> => {
    const res = await apiClient.get(`/customers/${id}`);
    return res.data.data;
  },

  create: async (data: Partial<Customer>): Promise<Customer> => {
    const res = await apiClient.post('/customers', data);
    return res.data.data;
  },

  update: async (id: string, data: Partial<Customer>): Promise<Customer> => {
    const res = await apiClient.put(`/customers/${id}`, data);
    return res.data.data;
  },

  updateStatus: async (id: string, status: string): Promise<Customer> => {
    const res = await apiClient.patch(`/customers/${id}/status`, { status });
    return res.data.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/customers/${id}`);
  },

  previewImport: async (file: File): Promise<CustomerImportPreviewResult> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post('/customers/import/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  confirmImport: async (data: CustomerImportRow[]): Promise<CustomerImportConfirmResult> => {
    const res = await apiClient.post('/customers/import/confirm', { data });
    return res.data.data;
  },
};

export interface CustomerImportRow {
  customerCode: string;
  name: string;
  phone: string;
  outstandingAmount: number;
  storeId?: string;
  storeName?: string;
  storeCode?: string;
  address?: string;
  permanentAddress?: string;
  isLinkedFinance?: boolean;
  financeName?: string;
  lastPaymentAmount?: number;
  lastBilledDate?: string;
}

export interface CustomerImportPreviewResult {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  records: Array<{
    rowNumber: number;
    isValid: boolean;
    errors: string[];
    data: CustomerImportRow;
  }>;
}

export interface CustomerImportConfirmResult {
  totalRows: number;
  imported: number;
  updated: number;
  failed: number;
  rowErrors: Array<{ rowNumber: number; customerCode: string; error: string }>;
}
