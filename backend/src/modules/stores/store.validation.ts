import { z } from 'zod';
import { StoreStatus, RegistrationPaymentStatus } from '@prisma/client';

export const createStoreSchema = z.object({
  body: z.object({
    vendorId: z.string().uuid('Invalid Vendor ID'),
    name: z.string().min(1, 'Name is required'),
    code: z.string().min(1, 'Store code is required'),
    email: z.string().email('Invalid email address'),
    phone: z.string().min(10, 'Phone must be at least 10 characters'),
    address: z.string().min(1, 'Address is required'),
    city: z.string().min(1, 'City is required'),
    state: z.string().min(1, 'State is required'),
    pincode: z.string().min(1, 'Pincode is required'),
    registrationPaymentStatus: z.enum([
      RegistrationPaymentStatus.PENDING,
      RegistrationPaymentStatus.PAID,
    ]).optional(),
    managerPassword: z.string().min(6, 'Password must be at least 6 characters').optional(),
  }),
});

export const updateStoreSchema = z.object({
  body: z.object({
    vendorId: z.string().uuid().optional(),
    name: z.string().min(1).optional(),
    code: z.string().min(1).optional(),
    email: z.string().email().optional(),
    phone: z.string().min(10).optional(),
    address: z.string().min(1).optional(),
    city: z.string().min(1).optional(),
    state: z.string().min(1).optional(),
    pincode: z.string().min(1).optional(),
    registrationPaymentStatus: z.enum([
      RegistrationPaymentStatus.PENDING,
      RegistrationPaymentStatus.PAID,
    ]).optional(),
    managerPassword: z.string().min(6).optional(),
  }),
});

export const resetManagerPasswordSchema = z.object({
  body: z.object({
    password: z.string().min(6, 'Password must be at least 6 characters'),
  }),
});

export const updateStoreStatusSchema = z.object({
  body: z.object({
    status: z.enum([StoreStatus.ACTIVE, StoreStatus.INACTIVE]),
  }),
});

export const updateStoreRegistrationPaymentSchema = z.object({
  body: z.object({
    registrationPaymentStatus: z.enum([
      RegistrationPaymentStatus.PENDING,
      RegistrationPaymentStatus.PAID,
    ]),
  }),
});

