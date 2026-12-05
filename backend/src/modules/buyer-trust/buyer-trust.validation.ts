import { z } from 'zod';

export const updateTrustStatusSchema = z.object({
  body: z.object({
    trustStatus: z.enum(['GOOD_STANDING', 'WATCH_LIST', 'FLAGGED', 'BLACKLISTED']),
    reason: z.string().max(500).optional(),
  }),
});

export const getBuyerTrustQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional().default(1),
    limit: z.coerce.number().int().positive().max(100).optional().default(10),
    trustStatus: z.enum(['GOOD_STANDING', 'WATCH_LIST', 'FLAGGED', 'BLACKLISTED']).optional(),
    searchCustomerName: z.string().optional(),
    searchCustomerCode: z.string().optional(),
    sortBy: z
      .enum(['totalOutstandingAll', 'vendorsWithDebt', 'lastStatusChange', 'updatedAt'])
      .optional()
      .default('updatedAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  }),
});
