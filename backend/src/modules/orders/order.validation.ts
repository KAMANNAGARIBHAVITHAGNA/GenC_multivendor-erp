import { z } from 'zod';
import { PaymentMethod, OrderStatus } from '@prisma/client';

export const createOrderSchema = z.object({
  body: z.object({
    customerId: z.string().uuid({ message: 'Valid customerId is required' }),
    storeId: z.string().uuid({ message: 'Valid storeId is required' }),
    paymentMethod: z.nativeEnum(PaymentMethod, { message: 'Invalid PaymentMethod' }),
    discount: z.number().min(0, { message: 'Discount cannot be negative' }).optional(),
    remarks: z.string().optional(),
    items: z
      .array(
        z.object({
          productId: z.string().uuid({ message: 'Valid productId is required' }),
          quantity: z.number().int().positive({ message: 'Quantity must be a positive integer' }),
          discount: z.number().min(0, { message: 'Discount cannot be negative' }).optional(),
        }),
      )
      .min(1, { message: 'Order must contain at least one item' }),
  }),
});

export const updateOrderStatusSchema = z.object({
  body: z.object({
    orderStatus: z.nativeEnum(OrderStatus, { message: 'Invalid OrderStatus' }),
  }),
});
