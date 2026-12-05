import { CustomerStatus, CustomerType } from '@prisma/client';

export interface CreateCustomerInput {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  creditLimit?: number;
  type?: CustomerType;
  userId?: string;
}

export interface UpdateCustomerInput {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  creditLimit?: number;
  type?: CustomerType;
  userId?: string;
}

export interface GetCustomerQuery {
  page?: number;
  limit?: number;
  search?: string;
  phone?: string;
  email?: string;
  city?: string;
  status?: CustomerStatus;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
