import { apiClient } from './client';

export interface BaseReportQuery {
  startDate?: string;
  endDate?: string;
  storeId?: string;
  customerId?: string;
  productId?: string;
  categoryId?: string;
  brandId?: string;
  orderStatus?: string;
  paymentMethod?: string;
  page?: number;
  limit?: number;
}

export interface SalesReportGroup {
  orders: number;
  sales: number;
  discount: number;
  tax: number;
  netSales: number;
}

export interface SalesReportResponse {
  summary: {
    totalOrders: number;
    totalSales: number;
    totalDiscount: number;
    totalTax: number;
    netSales: number;
  };
  daily: Record<string, SalesReportGroup>;
  weekly: Record<string, SalesReportGroup>;
  monthly: Record<string, SalesReportGroup>;
}

export interface PaymentReportItem {
  paymentNumber: string;
  customer: string;
  customerCode: string;
  store: string;
  paymentMethod: string;
  amount: number;
  referenceNumber?: string | null;
  paymentDate: string;
}

export interface PaymentReportResponse {
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  data: PaymentReportItem[];
}

export interface OutstandingReportItem {
  customer: string;
  customerCode: string;
  store: string;
  totalOutstanding: number;
  totalPaid: number;
  creditLimitUsed: number;
  lastPaymentDate?: string | null;
}

export interface OutstandingReportResponse {
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  data: OutstandingReportItem[];
}

export interface InventoryReportItem {
  store: string;
  product: string;
  sku: string;
  category: string;
  quantity: number;
  minimumStock: number;
  status: string;
}

export interface InventoryReportResponse {
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  data: InventoryReportItem[];
}

export interface ProductSalesReportItem {
  product?: string;
  sku?: string;
  quantitySold: number;
  revenue: number;
  averageSellingPrice: number;
}

export interface ProductSalesReportResponse {
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  data: ProductSalesReportItem[];
}

export interface StorePerformanceReportItem {
  store: string;
  totalOrders: number;
  totalRevenue: number;
  outstanding: number;
  totalCustomers: number;
}

export interface StorePerformanceReportResponse {
  data: StorePerformanceReportItem[];
}

export interface CustomerPurchaseHistoryResponse {
  customer: {
    name: string;
    customerCode: string;
    phone: string;
  };
  outstandingSummary: Array<{
    store: string;
    totalOutstanding: number;
    totalPaid: number;
  }>;
  orders: Array<{
    orderNumber: string;
    store: string;
    totalAmount: number;
    date: string;
    items: number;
  }>;
  payments: Array<{
    paymentNumber: string;
    store: string;
    amount: number;
    method: string;
    date: string;
  }>;
  productsPurchased: Array<{
    product: string;
    sku: string;
    totalQuantity: number;
    totalSpent: number;
  }>;
}

export const reportsApi = {
  getSales: async (params?: BaseReportQuery): Promise<SalesReportResponse> => {
    const res = await apiClient.get('/reports/sales', { params });
    return res.data.data;
  },

  getPayments: async (params?: BaseReportQuery): Promise<PaymentReportResponse> => {
    const res = await apiClient.get('/reports/payments', { params });
    return res.data.data;
  },

  getOutstanding: async (params?: BaseReportQuery): Promise<OutstandingReportResponse> => {
    const res = await apiClient.get('/reports/outstanding', { params });
    return res.data.data;
  },

  getInventory: async (params?: BaseReportQuery): Promise<InventoryReportResponse> => {
    const res = await apiClient.get('/reports/inventory', { params });
    return res.data.data;
  },

  getLowStock: async (params?: BaseReportQuery): Promise<InventoryReportResponse> => {
    const res = await apiClient.get('/reports/inventory/low-stock', { params });
    return res.data.data;
  },

  getProducts: async (params?: BaseReportQuery): Promise<ProductSalesReportResponse> => {
    const res = await apiClient.get('/reports/products', { params });
    return res.data.data;
  },

  getStores: async (params?: BaseReportQuery): Promise<StorePerformanceReportResponse> => {
    const res = await apiClient.get('/reports/stores', { params });
    return res.data.data;
  },

  getCustomerHistory: async (
    customerId: string,
    params?: BaseReportQuery,
  ): Promise<CustomerPurchaseHistoryResponse> => {
    const res = await apiClient.get(`/reports/customers/${customerId}`, { params });
    return res.data.data;
  },
};
