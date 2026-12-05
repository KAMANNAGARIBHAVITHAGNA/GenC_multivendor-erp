import { CategoryStatus } from '@prisma/client';

export interface GetCategoriesQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: CategoryStatus;
  parentId?: string; // support 'null' string to fetch root categories
  sortBy?: 'name' | 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}
