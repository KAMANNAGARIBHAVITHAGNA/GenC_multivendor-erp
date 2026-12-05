import { apiClient } from './client';

export interface Category {
  id: string;
  name: string;
  description?: string | null;
  parentId?: string | null;
  parent?: { id: string; name: string } | null;
  children?: Category[];
  status: 'ACTIVE' | 'INACTIVE' | 'DELETED';
  _count?: { products: number };
  createdAt: string;
}

export interface CategoryQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  parentId?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CategoriesResponse {
  categories: Category[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CategoryTreeItem extends Category {
  children?: CategoryTreeItem[];
}

export const categoriesApi = {
  getAll: async (params?: CategoryQueryParams): Promise<CategoriesResponse> => {
    const res = await apiClient.get('/categories', { params });
    return res.data.data;
  },

  getTree: async (): Promise<CategoryTreeItem[]> => {
    const res = await apiClient.get('/categories/tree');
    return res.data.data;
  },

  getById: async (id: string): Promise<Category> => {
    const res = await apiClient.get(`/categories/${id}`);
    return res.data.data;
  },

  create: async (data: { name: string; description?: string; parentId?: string }): Promise<Category> => {
    const res = await apiClient.post('/categories', data);
    return res.data.data;
  },

  update: async (id: string, data: Partial<Category>): Promise<Category> => {
    const res = await apiClient.put(`/categories/${id}`, data);
    return res.data.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/categories/${id}`);
  },
};
