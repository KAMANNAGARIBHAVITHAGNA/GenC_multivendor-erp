import { BuyerTrustStatus } from '@prisma/client';

export interface GetBuyerTrustQuery {
  page?: number;
  limit?: number;
  trustStatus?: BuyerTrustStatus;
  searchCustomerName?: string;
  searchCustomerCode?: string;
  sortBy?: 'totalOutstandingAll' | 'vendorsWithDebt' | 'lastStatusChange' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
}

export interface UpdateTrustStatusInput {
  trustStatus: BuyerTrustStatus;
  reason?: string;
}

export interface BuyerTrustSummary {
  trustStatus: BuyerTrustStatus;
  totalOutstandingAll: number;
  totalPaidAll: number;
  vendorsWithDebt: number;
  lastStatusChange: Date;
}
