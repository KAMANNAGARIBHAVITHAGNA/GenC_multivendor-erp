import { apiClient } from './client';

export interface Store {
  id: string;
  vendorId?: string;
  name: string;
  code: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  registrationPaymentStatus: 'PENDING' | 'PAID' | 'FAILED';
  isSyncEnabled: boolean;
  status: 'ACTIVE' | 'INACTIVE' | 'DELETED';
  vendor?: { id: string; name: string; email?: string };
  users?: Array<{ id: string; email: string; firstName: string; lastName: string; role: string; isActive: boolean }>;
  managerPassword?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoreQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  vendorId?: string;
  status?: string;
  city?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface StoresResponse {
  stores: Store[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const storesApi = {
  getAll: async (params?: StoreQueryParams): Promise<StoresResponse> => {
    const res = await apiClient.get('/stores', { params });
    return res.data.data;
  },

  getById: async (id: string): Promise<Store> => {
    const res = await apiClient.get(`/stores/${id}`);
    return res.data.data;
  },

  create: async (data: Partial<Store> & { managerPassword?: string }): Promise<Store> => {
    const res = await apiClient.post('/stores', data);
    return res.data.data;
  },

  update: async (id: string, data: Partial<Store> & { managerPassword?: string }): Promise<Store> => {
    const res = await apiClient.put(`/stores/${id}`, data);
    return res.data.data;
  },

  updateStatus: async (id: string, status: string): Promise<Store> => {
    const res = await apiClient.patch(`/stores/${id}/status`, { status });
    return res.data.data;
  },

  updateRegistrationPayment: async (
    id: string,
    registrationPaymentStatus: string,
  ): Promise<Store> => {
    const res = await apiClient.patch(`/stores/${id}/registration-payment`, {
      registrationPaymentStatus,
    });
    return res.data.data;
  },

  resetManagerPassword: async (id: string, password: string): Promise<any> => {
    const res = await apiClient.post(`/stores/${id}/reset-manager-password`, { password });
    return res.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/stores/${id}`);
  },
};
