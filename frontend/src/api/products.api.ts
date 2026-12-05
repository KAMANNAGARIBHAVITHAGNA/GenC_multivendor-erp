import { apiClient } from './client';

export interface ProductImage {
  id: string;
  url: string;
  fileName: string;
  isPrimary: boolean;
  displayOrder: number;
}

export interface ProductVideo {
  id: string;
  videoUrl: string;
  fileName: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  slug: string;
  eanCode: string;
  description?: string | null;
  packForm: string;
  packSize: string;
  hsnCode: string;
  gstPercentage: number;
  status: 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK' | 'DISCONTINUED' | 'DELETED';
  categoryId: string;
  brandId: string;
  manufacturerId: string;
  category?: { id: string; name: string };
  brand?: { id: string; name: string };
  manufacturer?: { id: string; name: string };
  images?: ProductImage[];
  videos?: ProductVideo[];
  inventory?: Array<{
    quantity: number;
    minimumStock: number;
    storeId: string;
  }>;
  pricing?: Array<{
    mrp: number;
    sellingPrice: number;
    storeId: string;
  }>;
  primaryImage?: { url: string } | null;
  inventorySummary?: number;
  availableStores?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductsResponse {
  products: Product[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  categoryId?: string;
  brandId?: string;
  manufacturerId?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ImportPreviewRecord {
  rowNumber: number;
  isValid: boolean;
  errors: string[];
  data: {
    sku?: string;
    productCode?: string;
    eanCode?: string;
    name?: string;
    description?: string | null;
    packForm?: string;
    packSize?: string;
    hsnCode?: string;
    gstPercentage?: number;
    status?: string;
    brandId?: string;
    categoryId?: string;
    manufacturerId?: string;
    willCreateBrand?: boolean;
    brandName?: string;
    willCreateCategory?: boolean;
    categoryName?: string;
    willCreateManufacturer?: boolean;
    manufacturerName?: string;
  };
}

export interface ImportPreviewResult {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  skippedRows?: number;
  validationErrors: Array<{
    rowNumber: number;
    errors: string[];
  }>;
  records: ImportPreviewRecord[];
}

export interface ImportConfirmResult {
  totalRows: number;
  imported: number;
  updated: number;
  skipped: number;
  failed: number;
  rowErrors: Array<{ rowNumber: number; sku: string; error: string }>;
}

export const productsApi = {
  getAll: async (params?: ProductQueryParams): Promise<ProductsResponse> => {
    const res = await apiClient.get('/products', { params });
    return res.data.data;
  },

  getById: async (id: string): Promise<Product> => {
    const res = await apiClient.get(`/products/${id}`);
    return res.data.data;
  },

  create: async (data: Partial<Product>): Promise<Product> => {
    const res = await apiClient.post('/products', data);
    return res.data.data;
  },

  update: async (id: string, data: Partial<Product>): Promise<Product> => {
    const res = await apiClient.put(`/products/${id}`, data);
    return res.data.data;
  },

  updateStatus: async (id: string, status: string): Promise<Product> => {
    const res = await apiClient.patch(`/products/${id}/status`, { status });
    return res.data.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/products/${id}`);
  },

  getCatalog: async (params?: ProductQueryParams): Promise<ProductsResponse> => {
    const res = await apiClient.get('/products/catalog/list', { params });
    return res.data.data;
  },

  previewImport: async (file: File): Promise<ImportPreviewResult> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post('/products/import/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  confirmImport: async (data: any[]): Promise<ImportConfirmResult> => {
    const res = await apiClient.post('/products/import/confirm', { data });
    return res.data.data;
  },

  uploadImages: async (productId: string, files: File[]): Promise<ProductImage[]> => {
    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));
    const res = await apiClient.post(`/products/${productId}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  deleteImage: async (imageId: string): Promise<void> => {
    await apiClient.delete(`/products/images/${imageId}`);
  },

  setPrimaryImage: async (imageId: string): Promise<void> => {
    await apiClient.put(`/products/images/${imageId}/primary`);
  },
};
