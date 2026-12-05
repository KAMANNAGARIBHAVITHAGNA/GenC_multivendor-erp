import { apiClient } from './client';

export interface Vendor {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  gstNumber?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'DELETED';
  createdAt: string;
  updatedAt: string;
}

export interface VendorQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface VendorsResponse {
  vendors: Vendor[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const vendorsApi = {
  getAll: async (params?: VendorQueryParams): Promise<VendorsResponse> => {
    const res = await apiClient.get('/vendors', { params });
    return res.data.data;
  },

  getById: async (id: string): Promise<Vendor> => {
    const res = await apiClient.get(`/vendors/${id}`);
    return res.data.data;
  },

  create: async (data: Partial<Vendor>): Promise<Vendor> => {
    const res = await apiClient.post('/vendors', data);
    return res.data.data;
  },

  update: async (id: string, data: Partial<Vendor>): Promise<Vendor> => {
    const res = await apiClient.put(`/vendors/${id}`, data);
    return res.data.data;
  },

  updateStatus: async (id: string, status: string): Promise<Vendor> => {
    const res = await apiClient.patch(`/vendors/${id}/status`, { status });
    return res.data.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/vendors/${id}`);
  },
};
