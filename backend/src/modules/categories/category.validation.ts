import { z } from 'zod';
import { CategoryStatus } from '@prisma/client';

export const createCategorySchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required'),
    description: z.string().optional(),
    parentId: z.string().uuid('Invalid Parent ID').optional().nullable(),
  }),
});

export const updateCategorySchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    parentId: z.string().uuid('Invalid Parent ID').optional().nullable(),
  }),
});

export const updateCategoryStatusSchema = z.object({
  body: z.object({
    status: z.enum([CategoryStatus.ACTIVE, CategoryStatus.INACTIVE]),
  }),
});
