import { OutstandingStatus } from '@prisma/client';

export interface CreateOutstandingInput {
  customerId: string;
  storeId: string;
  totalOutstanding?: number;
  totalPaid?: number;
  lastPaymentAmount?: number;
  creditLimitUsed?: number;
  lastPaymentDate?: string;
}

export interface UpdateOutstandingInput {
  totalOutstanding?: number;
  totalPaid?: number;
  lastPaymentAmount?: number;
  creditLimitUsed?: number;
  lastPaymentDate?: string;
}

export interface GetOutstandingQuery {
  page?: number;
  limit?: number;
  searchCustomerName?: string;
  searchCustomerCode?: string;
  searchPhone?: string;
  searchStoreName?: string;
  customerId?: string;
  storeId?: string;
  status?: OutstandingStatus;
  sortBy?: 'customerName' | 'customerCode' | 'totalOutstanding' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}
