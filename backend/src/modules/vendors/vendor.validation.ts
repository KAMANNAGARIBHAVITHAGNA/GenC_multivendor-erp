import { z } from 'zod';
import { VendorStatus } from '@prisma/client';

const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const createVendorSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required'),
    email: z.string().email('Invalid email address'),
    phone: z.string().min(10, 'Phone must be at least 10 characters'),
    gstNumber: z.string().regex(gstRegex, 'Invalid GST Number format').optional().or(z.literal('')),
    address: z.string().min(1, 'Address is required'),
    city: z.string().min(1, 'City is required'),
    state: z.string().min(1, 'State is required'),
    pincode: z.string().min(1, 'Pincode is required'),
  }),
});

export const updateVendorSchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    email: z.string().email().optional(),
    phone: z.string().min(10).optional(),
    gstNumber: z.string().regex(gstRegex, 'Invalid GST Number format').optional().or(z.literal('')),
    address: z.string().min(1).optional(),
    city: z.string().min(1).optional(),
    state: z.string().min(1).optional(),
    pincode: z.string().min(1).optional(),
  }),
});

export const updateVendorStatusSchema = z.object({
  body: z.object({
    status: z.enum([VendorStatus.ACTIVE, VendorStatus.INACTIVE]),
  }),
});
