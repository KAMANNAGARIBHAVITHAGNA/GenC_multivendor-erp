import { z } from 'zod';
import { SupportTicketPriority, SupportTicketStatus } from '@prisma/client';

export const createSupportTicketSchema = z.object({
  body: z.object({
    subject: z
      .string()
      .min(1, 'Subject is required')
      .max(200, 'Subject must be less than 200 characters')
      .trim(),
    description: z
      .string()
      .min(1, 'Description is required')
      .max(5000, 'Description must be less than 5000 characters')
      .trim(),
    priority: z.nativeEnum(SupportTicketPriority).default(SupportTicketPriority.MEDIUM),
    storeId: z.string().uuid().optional(),
  }),
});

export const addSupportTicketMessageSchema = z.object({
  body: z.object({
    message: z
      .string()
      .min(1, 'Message is required')
      .max(5000, 'Message must be less than 5000 characters')
      .trim(),
  }),
});

export const updateSupportTicketStatusSchema = z.object({
  body: z.object({
    status: z.nativeEnum(SupportTicketStatus),
    remarks: z.string().max(1000).optional(),
  }),
});

export const assignSupportTicketSchema = z.object({
  body: z.object({
    assignedTo: z.string().uuid('Invalid user ID'),
  }),
});

export const updateSupportTicketPrioritySchema = z.object({
  body: z.object({
    priority: z.nativeEnum(SupportTicketPriority),
  }),
});
