import { z } from 'zod';
import { TransactionType, TransactionSource } from '@prisma/client';

export const createTransactionSchema = z.object({
  body: z
    .object({
      inventoryId: z.string().uuid('Invalid inventory ID'),
      transactionType: z.nativeEnum(TransactionType),
      quantityChanged: z.number().positive('Quantity must be greater than 0'),
      reason: z.string().optional(),
      remarks: z.string().optional(),
      createdBy: z.string().optional(),
      source: z.nativeEnum(TransactionSource).optional().default(TransactionSource.MANUAL),
      reference: z.string().optional(),
    })
    .refine(
      (data) => {
        if (
          (data.transactionType === TransactionType.DAMAGE ||
            data.transactionType === TransactionType.ADJUSTMENT) &&
          !data.reason
        ) {
          return false;
        }
        return true;
      },
      {
        message: 'Reason is required for DAMAGE or ADJUSTMENT transactions',
        path: ['reason'],
      },
    ),
});

export const getTransactionsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional().default(1),
    limit: z.coerce.number().int().positive().optional().default(50),
    storeId: z.string().uuid().optional(),
    productId: z.string().uuid().optional(),
    transactionType: z.nativeEnum(TransactionType).optional(),
    startDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: 'Invalid date string' }).optional(),
    endDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: 'Invalid date string' }).optional(),
  }),
});
