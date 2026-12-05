import { z } from 'zod';
import { PaymentMethod } from '@prisma/client';

export const createPaymentSchema = z.object({
  body: z
    .object({
      customerId: z.string().uuid({ message: 'Valid customerId is required' }),
      storeId: z.string().uuid({ message: 'Valid storeId is required' }),
      customerOutstandingId: z.string().uuid().optional(),
      orderId: z.string().uuid().optional(),
      amount: z.number().positive({ message: 'Payment amount must be greater than zero' }),
      paymentMethod: z.nativeEnum(PaymentMethod, { message: 'Invalid PaymentMethod' }),
      referenceNumber: z.string().optional(),
      remarks: z.string().optional(),
    })
    .superRefine((data, ctx) => {
      // Validate referenceNumber based on PaymentMethod
      const requiresReference = (
        [PaymentMethod.UPI, PaymentMethod.CARD, PaymentMethod.BANK_TRANSFER] as PaymentMethod[]
      ).includes(data.paymentMethod);

      if (requiresReference && !data.referenceNumber) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'referenceNumber is required for this payment method',
          path: ['referenceNumber'],
        });
      }
    }),
});
