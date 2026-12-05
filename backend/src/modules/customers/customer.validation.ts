import { z } from 'zod';
import { CustomerStatus, CustomerType } from '@prisma/client';

export const createCustomerSchema = z.object({
  body: z
    .object({
      customerCode: z.string().optional(),
      name: z.string().min(2, 'Name must be at least 2 characters'),
      phone: z.string().min(10, 'Phone must be at least 10 digits'),
      email: z
        .union([
          z.string().trim().email('Invalid email address'),
          z.literal(''),
        ])
        .optional()
        .nullable(),
      address: z.string().optional().nullable(),
      permanentAddress: z.string().optional().nullable(),
      city: z.string().optional().nullable(),
      state: z.string().optional().nullable(),
      pincode: z.string().optional().nullable(),
      creditLimit: z.number().min(0, 'Credit Limit cannot be negative').optional(),
      type: z.nativeEnum(CustomerType).optional(),
      userId: z.string().uuid('Invalid user ID').optional().nullable(),
      lastBilledDate: z.string().optional().nullable(),
      isLinkedFinance: z.boolean().optional(),
      financeName: z.string().optional().nullable(),
      outstandingAmount: z.number().optional(),
      lastRecoveryAmount: z.number().optional(),
      storeId: z.string().optional().nullable(),
    })
    .passthrough(),
});

export const updateCustomerSchema = z.object({
  body: z
    .object({
      name: z.string().min(2, 'Name must be at least 2 characters').optional(),
      phone: z.string().min(10, 'Phone must be at least 10 digits').optional(),
      email: z
        .union([
          z.string().trim().email('Invalid email address'),
          z.literal(''),
        ])
        .optional()
        .nullable(),
      address: z.string().optional().nullable(),
      permanentAddress: z.string().optional().nullable(),
      city: z.string().optional().nullable(),
      state: z.string().optional().nullable(),
      pincode: z.string().optional().nullable(),
      creditLimit: z.number().min(0, 'Credit Limit cannot be negative').optional(),
      type: z.nativeEnum(CustomerType).optional(),
      userId: z.string().uuid('Invalid user ID').optional().nullable(),
      lastBilledDate: z.string().optional().nullable(),
      isLinkedFinance: z.boolean().optional(),
      financeName: z.string().optional().nullable(),
    })
    .passthrough(),
});

export const updateCustomerStatusSchema = z.object({
  body: z.object({
    status: z.enum([CustomerStatus.ACTIVE, CustomerStatus.INACTIVE]),
  }),
});
