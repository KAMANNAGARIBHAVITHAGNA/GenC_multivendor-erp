import { z } from 'zod';
import { BrandStatus } from '@prisma/client';

export const createBrandSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required'),
    description: z.string().optional(),
  }),
});

export const updateBrandSchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
  }),
});

export const updateBrandStatusSchema = z.object({
  body: z.object({
    status: z.enum([BrandStatus.ACTIVE, BrandStatus.INACTIVE]),
  }),
});
