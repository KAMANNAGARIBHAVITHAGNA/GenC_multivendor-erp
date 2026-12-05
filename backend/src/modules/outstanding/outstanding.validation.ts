import { z } from 'zod';
import { OutstandingStatus } from '@prisma/client';

export const createOutstandingSchema = z.object({
  body: z
    .object({
      customerId: z.string().uuid('Invalid Customer ID'),
      storeId: z.string().uuid('Invalid Store ID'),
      totalOutstanding: z.number().min(0, 'totalOutstanding cannot be negative').optional(),
      totalPaid: z.number().min(0, 'totalPaid cannot be negative').optional(),
      lastPaymentAmount: z.number().min(0, 'lastPaymentAmount cannot be negative').optional(),
      creditLimitUsed: z.number().min(0, 'creditLimitUsed cannot be negative').optional(),
      lastPaymentDate: z.string().datetime().optional(),
    })
    .refine(
      (data) => {
        if (data.lastPaymentAmount !== undefined && data.totalPaid !== undefined) {
          return data.lastPaymentAmount <= data.totalPaid;
        }
        return true;
      },
      {
        message: 'lastPaymentAmount cannot be greater than totalPaid',
        path: ['lastPaymentAmount'],
      },
    ),
});

export const updateOutstandingSchema = z.object({
  body: z.object({
    totalOutstanding: z.number().min(0, 'totalOutstanding cannot be negative').optional(),
    totalPaid: z.number().min(0, 'totalPaid cannot be negative').optional(),
    lastPaymentAmount: z.number().min(0, 'lastPaymentAmount cannot be negative').optional(),
    creditLimitUsed: z.number().min(0, 'creditLimitUsed cannot be negative').optional(),
    lastPaymentDate: z.string().datetime().optional(),
  }),
});

export const updateOutstandingStatusSchema = z.object({
  body: z.object({
    status: z.enum([OutstandingStatus.ACTIVE, OutstandingStatus.INACTIVE]),
  }),
});
