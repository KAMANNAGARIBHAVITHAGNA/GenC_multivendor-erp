import { apiClient } from './client';

export interface Manufacturer {
  id: string;
  name: string;
  description?: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'DELETED';
  _count?: { products: number };
  createdAt: string;
}

export interface ManufacturerQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ManufacturersResponse {
  manufacturers: Manufacturer[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const manufacturersApi = {
  getAll: async (params?: ManufacturerQueryParams): Promise<ManufacturersResponse> => {
    const res = await apiClient.get('/manufacturers', { params });
    return res.data.data;
  },

  getById: async (id: string): Promise<Manufacturer> => {
    const res = await apiClient.get(`/manufacturers/${id}`);
    return res.data.data;
  },

  create: async (data: { name: string; description?: string }): Promise<Manufacturer> => {
    const res = await apiClient.post('/manufacturers', data);
    return res.data.data;
  },

  update: async (id: string, data: { name?: string; description?: string }): Promise<Manufacturer> => {
    const res = await apiClient.put(`/manufacturers/${id}`, data);
    return res.data.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/manufacturers/${id}`);
  },
};
