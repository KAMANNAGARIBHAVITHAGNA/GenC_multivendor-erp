import { z } from 'zod';
import { PaymentMethod, OrderStatus } from '@prisma/client';

// Accept both date-only ("2024-01-01") and full ISO datetime ("2024-01-01T00:00:00.000Z")
const dateString = z.string().refine(
  (val) => !isNaN(Date.parse(val)),
  { message: 'Invalid date string' },
);

export const baseReportQuerySchema = z.object({
  query: z.object({
    startDate: dateString.optional(),
    endDate: dateString.optional(),
    vendorId: z.string().uuid().optional(),
    storeId: z.string().uuid().optional(),
    customerId: z.string().uuid().optional(),
    productId: z.string().uuid().optional(),
    categoryId: z.string().uuid().optional(),
    brandId: z.string().uuid().optional(),
    paymentMethod: z.nativeEnum(PaymentMethod).optional(),
    orderStatus: z.nativeEnum(OrderStatus).optional(),
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().optional(),
  }),
});
