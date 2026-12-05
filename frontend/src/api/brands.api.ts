import { apiClient } from './client';

export interface Brand {
  id: string;
  name: string;
  description?: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'DELETED';
  _count?: { products: number };
  createdAt: string;
}

export interface BrandQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface BrandsResponse {
  brands: Brand[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const brandsApi = {
  getAll: async (params?: BrandQueryParams): Promise<BrandsResponse> => {
    const res = await apiClient.get('/brands', { params });
    return res.data.data;
  },

  getById: async (id: string): Promise<Brand> => {
    const res = await apiClient.get(`/brands/${id}`);
    return res.data.data;
  },

  create: async (data: { name: string; description?: string }): Promise<Brand> => {
    const res = await apiClient.post('/brands', data);
    return res.data.data;
  },

  update: async (id: string, data: { name?: string; description?: string }): Promise<Brand> => {
    const res = await apiClient.put(`/brands/${id}`, data);
    return res.data.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/brands/${id}`);
  },
};
