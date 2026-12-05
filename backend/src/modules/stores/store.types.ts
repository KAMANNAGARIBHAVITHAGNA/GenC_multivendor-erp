import { StoreStatus } from '@prisma/client';

export interface GetStoresQuery {
  page?: number;
  limit?: number;
  search?: string;
  vendorId?: string;
  status?: StoreStatus;
  city?: string;
  sortBy?: 'name' | 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}
