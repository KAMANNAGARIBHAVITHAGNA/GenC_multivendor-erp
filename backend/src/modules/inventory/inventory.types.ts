import { InventoryStatus } from '@prisma/client';

export interface CreateInventoryInput {
  storeId: string;
  productId: string;
  quantity: number;
  minimumStock: number;
}

export interface UpdateInventoryInput {
  quantity?: number;
  minimumStock?: number;
}

export interface GetInventoryQuery {
  page?: number;
  limit?: number;
  search?: string;
  sku?: string;
  storeId?: string;
  categoryId?: string;
  brandId?: string;
  status?: InventoryStatus;
  sortBy?: 'quantity' | 'updatedAt' | 'productName';
  sortOrder?: 'asc' | 'desc';
}
