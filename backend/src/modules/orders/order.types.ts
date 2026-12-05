import { PaymentMethod, OrderStatus } from '@prisma/client';

export interface CreateOrderItemInput {
  productId: string;
  quantity: number;
  discount?: number; // Only optional frontend discount per item, unitPrice must NEVER be sent
}

export interface CreateOrderInput {
  customerId: string;
  storeId: string;
  paymentMethod: PaymentMethod;
  discount?: number;
  remarks?: string;
  items: CreateOrderItemInput[];
}

export interface UpdateOrderStatusInput {
  orderStatus: OrderStatus;
}

export interface GetOrdersQuery {
  page?: string | number;
  limit?: string | number;
  searchOrderNumber?: string;
  searchCustomerName?: string;
  searchStoreName?: string;
  customerId?: string;
  storeId?: string;
  paymentStatus?: string;
  orderStatus?: string;
  paymentMethod?: string;
  sortBy?: 'createdAt' | 'totalAmount' | 'orderNumber';
  sortOrder?: 'asc' | 'desc';
}
