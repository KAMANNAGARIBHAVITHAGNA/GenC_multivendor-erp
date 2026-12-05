import { apiClient } from './client';
import { PaymentRecord } from './payments.api';

export interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  tax: number;
  total: number;
  product?: {
    id: string;
    name: string;
    sku: string;
    brand?: { name: string };
    category?: { name: string };
  };
}

export interface Order {
  id: string;
  orderNumber: string;
  storeId: string;
  customerId: string;
  subtotal: number;
  discount: number;
  tax: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';
  orderStatus: 'PENDING' | 'PROCESSING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
  remarks?: string | null;
  createdBy?: string | null;
  confirmedAt?: string | null;
  confirmedBy?: string | null;
  customer?: { id: string; name: string; customerCode: string; phone?: string; address?: string; city?: string; state?: string; pincode?: string };
  store?: { id: string; name: string; code: string; email?: string; phone?: string; address?: string };
  orderItems?: OrderItem[];
  payments?: PaymentRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  customerId?: string;
  storeId?: string;
  orderStatus?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface OrdersResponse {
  data: Order[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreateOrderInput {
  customerId: string;
  storeId: string;
  paymentMethod: string;
  discount?: number;
  remarks?: string;
  items: Array<{
    productId: string;
    quantity: number;
    discount?: number;
  }>;
}

export const ordersApi = {
  getAll: async (params?: OrderQueryParams): Promise<OrdersResponse> => {
    const res = await apiClient.get('/orders', { params });
    return res.data;
  },

  getById: async (id: string): Promise<Order> => {
    const res = await apiClient.get(`/orders/${id}`);
    return res.data.data;
  },

  create: async (data: CreateOrderInput): Promise<Order> => {
    const res = await apiClient.post('/orders', data);
    return res.data.data;
  },

  updateStatus: async (id: string, orderStatus: string): Promise<Order> => {
    const res = await apiClient.patch(`/orders/${id}/status`, { orderStatus });
    return res.data.data;
  },

  confirm: async (id: string): Promise<Order> => {
    const res = await apiClient.patch(`/orders/${id}/confirm`);
    return res.data.data;
  },

  downloadShippingLabel: async (id: string, orderNumber: string): Promise<void> => {
    const res = await apiClient.get(`/orders/${id}/shipping-label`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `shipping-label-${orderNumber}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
