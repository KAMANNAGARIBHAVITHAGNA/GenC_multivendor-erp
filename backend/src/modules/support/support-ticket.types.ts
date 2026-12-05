import { SupportTicketPriority, SupportTicketStatus } from '@prisma/client';

export interface CreateSupportTicketInput {
  subject: string;
  description: string;
  priority: SupportTicketPriority;
  storeId?: string;
}

export interface SupportTicketMessageInput {
  message: string;
}

export interface UpdateSupportTicketStatusInput {
  status: SupportTicketStatus;
  remarks?: string;
}

export interface AssignSupportTicketInput {
  assignedTo: string;
}

export interface UpdateSupportTicketPriorityInput {
  priority: SupportTicketPriority;
}

export interface GetSupportTicketsQuery {
  page?: string;
  limit?: string;
  status?: SupportTicketStatus;
  priority?: SupportTicketPriority;
  storeId?: string;
  assignedTo?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}
