import { z } from 'zod';
import { InventoryStatus } from '@prisma/client';

export const createInventorySchema = z.object({
  body: z.object({
    storeId: z.string().uuid('Invalid store ID'),
    productId: z.string().uuid('Invalid product ID'),
    quantity: z.number().int().min(0, 'Quantity cannot be negative'),
    minimumStock: z.number().int().min(0, 'Minimum stock cannot be negative'),
  }),
});

export const updateInventorySchema = z.object({
  body: z.object({
    quantity: z.number().int().min(0, 'Quantity cannot be negative').optional(),
    minimumStock: z.number().int().min(0, 'Minimum stock cannot be negative').optional(),
  }),
});

export const updateInventoryStatusSchema = z.object({
  body: z.object({
    status: z.enum([InventoryStatus.ACTIVE, InventoryStatus.INACTIVE]),
  }),
});
