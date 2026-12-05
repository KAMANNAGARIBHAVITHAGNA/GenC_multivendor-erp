import { TransactionType, TransactionSource } from '@prisma/client';

export interface CreateInventoryTransactionDTO {
  inventoryId: string;
  transactionType: TransactionType;
  quantityChanged: number;
  reason?: string;
  remarks?: string;
  createdBy?: string;
  source?: TransactionSource;
  reference?: string;
}

export interface InventoryTransactionQuery {
  page?: number;
  limit?: number;
  storeId?: string;
  productId?: string;
  transactionType?: TransactionType;
  startDate?: string;
  endDate?: string;
}
