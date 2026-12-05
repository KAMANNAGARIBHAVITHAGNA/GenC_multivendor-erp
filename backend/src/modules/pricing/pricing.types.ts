import { PricingStatus } from '@prisma/client';

export interface CreatePricingInput {
  storeId: string;
  productId: string;
  mrp: number;
  sellingPrice: number;
}

export interface UpdatePricingInput {
  mrp?: number;
  sellingPrice?: number;
}

export interface GetPricingQuery {
  page?: number;
  limit?: number;
  search?: string;
  sku?: string;
  storeId?: string;
  categoryId?: string;
  brandId?: string;
  status?: PricingStatus;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
