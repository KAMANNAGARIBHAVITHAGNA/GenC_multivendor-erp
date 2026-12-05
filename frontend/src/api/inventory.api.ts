import { apiClient } from './client';

export interface InventoryItem {
  id: string;
  productId: string;
  storeId: string;
  quantity: number;
  minimumStock: number;
  status: 'ACTIVE' | 'INACTIVE' | 'DELETED';
  isLowStock?: boolean;
  product?: {
    id: string;
    name: string;
    sku: string;
    eanCode: string;
    category?: { id: string; name: string };
    brand?: { id: string; name: string };
    manufacturer?: { id: string; name: string };
  };
  store?: {
    id: string;
    name: string;
    code: string;
    email?: string;
    phone?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface InventoryQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sku?: string;
  storeId?: string;
  categoryId?: string;
  brandId?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface InventoryResponse {
  data: InventoryItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const inventoryApi = {
  getAll: async (params?: InventoryQueryParams): Promise<InventoryResponse> => {
    const res = await apiClient.get('/inventory', { params });
    return res.data;
  },

  getLowStock: async (): Promise<InventoryItem[]> => {
    const res = await apiClient.get('/inventory/low-stock');
    return res.data.data;
  },

  getById: async (id: string): Promise<InventoryItem> => {
    const res = await apiClient.get(`/inventory/${id}`);
    return res.data.data;
  },

  create: async (data: {
    productId: string;
    storeId: string;
    quantity: number;
    minimumStock: number;
  }): Promise<InventoryItem> => {
    const res = await apiClient.post('/inventory', data);
    return res.data.data;
  },

  update: async (
    id: string,
    data: { quantity?: number; minimumStock?: number },
  ): Promise<InventoryItem> => {
    const res = await apiClient.put(`/inventory/${id}`, data);
    return res.data.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/inventory/${id}`);
  },
};
