import { z } from 'zod';

export const confirmPricingImportSchema = z.object({
  body: z.object({
    records: z
      .array(
        z.object({
          storeId: z.string().uuid(),
          productId: z.string().uuid(),
          mrp: z.number().positive(),
          sellingPrice: z.number().positive(),
          storeName: z.string(),
          productName: z.string(),
          eanCode: z.string(),
        }),
      )
      .refine((records) => records.every((r) => r.sellingPrice <= r.mrp), {
        message: 'Selling price must be less than or equal to MRP',
      }),
  }),
});
