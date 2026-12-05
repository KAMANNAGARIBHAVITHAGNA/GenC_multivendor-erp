import { z } from 'zod';
import { PricingStatus } from '@prisma/client';

export const createPricingSchema = z.object({
  body: z
    .object({
      storeId: z.string().uuid('Invalid store ID'),
      productId: z.string().uuid('Invalid product ID'),
      mrp: z.number().positive('MRP must be greater than 0'),
      sellingPrice: z.number().positive('Selling Price must be greater than 0'),
    })
    .refine((data) => data.sellingPrice <= data.mrp, {
      message: 'Selling price cannot be greater than MRP',
      path: ['sellingPrice'],
    }),
});

export const updatePricingSchema = z.object({
  body: z
    .object({
      mrp: z.number().positive('MRP must be greater than 0').optional(),
      sellingPrice: z.number().positive('Selling Price must be greater than 0').optional(),
    })
    .refine(
      (data) => {
        if (data.sellingPrice !== undefined && data.mrp !== undefined) {
          return data.sellingPrice <= data.mrp;
        }
        return true;
      },
      {
        message: 'Selling price cannot be greater than MRP',
        path: ['sellingPrice'],
      },
    ),
});

export const updatePricingStatusSchema = z.object({
  body: z.object({
    status: z.enum([PricingStatus.ACTIVE, PricingStatus.INACTIVE]),
  }),
});
