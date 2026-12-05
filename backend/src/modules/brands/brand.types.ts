import { BrandStatus } from '@prisma/client';

export interface GetBrandsQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: BrandStatus;
  sortBy?: 'name' | 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}
