import { z } from 'zod';
import { ManufacturerStatus } from '@prisma/client';

export const createManufacturerSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required'),
    description: z.string().optional(),
  }),
});

export const updateManufacturerSchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
  }),
});

export const updateManufacturerStatusSchema = z.object({
  body: z.object({
    status: z.enum([ManufacturerStatus.ACTIVE, ManufacturerStatus.INACTIVE]),
  }),
});
