import { apiClient } from './client';

export interface PricingItem {
  id: string;
  storeId: string;
  productId: string;
  mrp: number;
  sellingPrice: number;
  effectiveFrom: string;
  status: 'ACTIVE' | 'INACTIVE' | 'DELETED';
  store?: { id: string; name: string; code: string };
  product?: { id: string; name: string; sku: string };
  createdAt: string;
  updatedAt: string;
}

export interface PricingQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  storeId?: string;
  productId?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PricingResponse {
  data: PricingItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface PriceComparisonResult {
  product: { id: string; name: string; sku: string };
  pricingData: Array<{
    mrp: number;
    sellingPrice: number;
    store: { id: string; name: string; code: string };
  }>;
  priceMismatch: boolean;
  lowestPrice: number;
  highestPrice: number;
  priceDifference: number;
}

export const pricingApi = {
  getAll: async (params?: PricingQueryParams): Promise<PricingResponse> => {
    const res = await apiClient.get('/pricing', { params });
    return res.data;
  },

  getById: async (id: string): Promise<PricingItem> => {
    const res = await apiClient.get(`/pricing/${id}`);
    return res.data.data;
  },

  create: async (data: {
    storeId: string;
    productId: string;
    mrp: number;
    sellingPrice: number;
  }): Promise<PricingItem> => {
    const res = await apiClient.post('/pricing', data);
    return res.data.data;
  },

  update: async (
    id: string,
    data: { mrp?: number; sellingPrice?: number },
  ): Promise<PricingItem> => {
    const res = await apiClient.put(`/pricing/${id}`, data);
    return res.data.data;
  },

  compare: async (productId: string): Promise<PriceComparisonResult> => {
    const res = await apiClient.get(`/pricing/compare/${productId}`);
    return res.data.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/pricing/${id}`);
  },
};
