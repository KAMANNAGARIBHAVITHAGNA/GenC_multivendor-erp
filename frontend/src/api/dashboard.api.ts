import { apiClient } from './client';

export interface DashboardSummary {
  totalVendors: number;
  totalStores: number;
  totalProducts: number;
  totalCustomers: number;
  todaysOrders: number;
  todaysSales: number;
  todaysPayments: number;
  totalOutstanding: number;
  lowStockProducts: number;
}

export interface SalesData {
  daily: Record<string, number>;
  weekly: Record<string, number>;
  monthly: Record<string, number>;
}

export interface OrderTrends {
  dailyTrends: Record<string, number>;
}

export interface PaymentStat {
  method: string;
  totalAmount: number;
  count: number;
}

export interface OutstandingStats {
  totalOutstanding: number;
  topCustomers: Array<{
    name: string;
    code: string;
    amount: number;
  }>;
  storeWise: Array<{
    storeId: string;
    storeName: string;
    amount: number;
  }>;
}

export interface InventoryStats {
  totalQuantity: number;
  lowStockCount: number;
  outOfStockCount: number;
  lowStockItems: Array<{
    product: string;
    sku: string;
    store: string;
    quantity: number;
    min: number;
  }>;
  outOfStockItems: Array<{
    product: string;
    sku: string;
    store: string;
    quantity: number;
    min: number;
  }>;
}

export interface TopProduct {
  productId: string;
  name: string;
  sku: string;
  category: string;
  quantitySold: number;
  totalRevenue: number;
}

export const dashboardApi = {
  getSummary: async (): Promise<DashboardSummary> => {
    const res = await apiClient.get('/dashboard/summary');
    return res.data.data;
  },

  getSales: async (): Promise<SalesData> => {
    const res = await apiClient.get('/dashboard/sales');
    return res.data.data;
  },

  getOrders: async (): Promise<OrderTrends> => {
    const res = await apiClient.get('/dashboard/orders');
    return res.data.data;
  },

  getPayments: async (): Promise<PaymentStat[]> => {
    const res = await apiClient.get('/dashboard/payments');
    return res.data.data;
  },

  getOutstanding: async (): Promise<OutstandingStats> => {
    const res = await apiClient.get('/dashboard/outstanding');
    return res.data.data;
  },

  getInventory: async (): Promise<InventoryStats> => {
    const res = await apiClient.get('/dashboard/inventory');
    return res.data.data;
  },

  getTopProducts: async (): Promise<TopProduct[]> => {
    const res = await apiClient.get('/dashboard/top-products');
    return res.data.data;
  },
};
