import { VendorStatus } from '@prisma/client';

export interface GetVendorsQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: VendorStatus;
  sortBy?: 'name' | 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}
