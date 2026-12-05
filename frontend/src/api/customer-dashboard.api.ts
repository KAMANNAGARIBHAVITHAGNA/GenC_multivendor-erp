import { apiClient } from './client';

export interface CustomerAttachment {
  id: string;
  customerId?: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  createdAt: string;
}

export interface CustomerDashboardData {
  id: string;
  customerCode: string;
  name: string;
  phone: string;
  email?: string | null;
  creditLimit: number;
  type: string;
  status: string;
  outstandings?: Array<{
    id: string;
    storeId?: string;
    totalOutstanding: number;
    totalPaid: number;
    creditLimitUsed: number;
    lastPaymentAmount: number;
    lastPaymentDate?: string;
    store?: { id: string; name: string; code: string };
  }>;
  orders?: Array<{
    id: string;
    orderNumber: string;
    totalAmount: number;
    paymentMethod: string;
    paymentStatus: string;
    orderStatus: string;
    createdAt: string;
    store?: { name: string };
  }>;
  payments?: Array<{
    id: string;
    paymentNumber: string;
    amount: number;
    paymentMethod: string;
    createdAt: string;
    store?: { name: string };
  }>;
  attachments?: CustomerAttachment[];
}

export interface CustomerSyncPreviewRecord {
  rowNumber: number;
  isValid: boolean;
  errors: string[];
  data: Record<string, any>;
}

export const customerDashboardApi = {
  get360Data: async (customerId: string): Promise<CustomerDashboardData> => {
    const res = await apiClient.get(`/customer-dashboard/${customerId}`);
    return res.data.data;
  },

  previewSyncExcel: async (file: File): Promise<CustomerSyncPreviewRecord[]> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post('/customer-dashboard/import/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  confirmSyncQueue: async (records: any[]): Promise<{ queuedCount: number }> => {
    const res = await apiClient.post('/customer-dashboard/import/confirm', { records });
    return res.data.data;
  },

  executeSync: async (storeId: string): Promise<{ createdCount: number; updatedCount: number }> => {
    const res = await apiClient.post('/customer-dashboard/sync', { storeId });
    return res.data.data;
  },

  uploadAttachment: async (customerId: string, file: File): Promise<CustomerAttachment> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post(`/customer-dashboard/${customerId}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  deleteAttachment: async (attachmentId: string): Promise<void> => {
    await apiClient.delete(`/customer-dashboard/attachments/${attachmentId}`);
  },
};
