import { apiClient } from './client';

export interface InventoryTransaction {
  id: string;
  inventoryId: string;
  transactionType: 'IN' | 'OUT' | 'RETURN' | 'DAMAGE' | 'ADJUSTMENT';
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  reason?: string | null;
  remarks?: string | null;
  source: 'MANUAL' | 'ORDER' | 'PURCHASE' | 'RETURN' | 'ADJUSTMENT' | 'SYSTEM';
  reference?: string | null;
  createdBy?: string | null;
  inventory?: {
    store?: { name: string };
    product?: { name: string; sku: string };
  };
  createdAt: string;
}

export interface InventoryTransactionsResponse {
  data: InventoryTransaction[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const inventoryTransactionsApi = {
  getAll: async (params?: any): Promise<InventoryTransactionsResponse> => {
    const res = await apiClient.get('/inventory-transactions', { params });
    return res.data.data;
  },

  create: async (data: {
    inventoryId: string;
    transactionType: 'IN' | 'OUT' | 'RETURN' | 'DAMAGE' | 'ADJUSTMENT';
    quantityChanged: number;
    reason?: string;
    remarks?: string;
    source?: string;
    reference?: string;
  }): Promise<InventoryTransaction> => {
    const res = await apiClient.post('/inventory-transactions', data);
    return res.data.data;
  },
};
