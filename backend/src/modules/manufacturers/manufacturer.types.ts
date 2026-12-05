import { ManufacturerStatus } from '@prisma/client';

export interface GetManufacturersQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: ManufacturerStatus;
  sortBy?: 'name' | 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}
