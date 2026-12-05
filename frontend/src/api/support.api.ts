import { apiClient } from './client';

export interface SupportTicketMessage {
  id: string;
  ticketId: string;
  senderId: string;
  message: string;
  sender?: { id: string; firstName: string; lastName: string; role: string };
  createdAt: string;
}

export interface SupportTicketHistory {
  id: string;
  ticketId: string;
  action: string;
  oldStatus?: string | null;
  newStatus?: string | null;
  remarks?: string | null;
  performedBy: string;
  user?: { id: string; firstName: string; lastName: string; role: string };
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  userId: string;
  storeId?: string | null;
  subject: string;
  description: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | 'REOPENED';
  assignedTo?: string | null;
  resolvedAt?: string | null;
  closedAt?: string | null;
  user?: { id: string; firstName: string; lastName: string; email: string };
  store?: { id: string; name: string };
  assignedAdmin?: { id: string; firstName: string; lastName: string };
  messages?: SupportTicketMessage[];
  history?: SupportTicketHistory[];
  createdAt: string;
  updatedAt: string;
}

export interface SupportSummary {
  totalTickets: number;
  openTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  closedTickets: number;
  reopenedTickets: number;
  urgentTickets: number;
}

export interface SupportQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  priority?: string;
  storeId?: string;
  assignedTo?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface SupportTicketsResponse {
  data: SupportTicket[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const supportApi = {
  getAll: async (params?: SupportQueryParams): Promise<SupportTicketsResponse> => {
    const res = await apiClient.get('/support', { params });
    return res.data;
  },

  getMyTickets: async (params?: SupportQueryParams): Promise<SupportTicketsResponse> => {
    const res = await apiClient.get('/support/my-tickets', { params });
    return res.data;
  },

  getSummary: async (): Promise<SupportSummary> => {
    const res = await apiClient.get('/support/summary');
    return res.data.data;
  },

  getById: async (id: string): Promise<SupportTicket> => {
    const res = await apiClient.get(`/support/${id}`);
    return res.data.data;
  },

  create: async (data: {
    subject: string;
    description: string;
    priority: string;
    storeId?: string;
  }): Promise<SupportTicket> => {
    const res = await apiClient.post('/support', data);
    return res.data.data;
  },

  addMessage: async (id: string, message: string): Promise<SupportTicketMessage> => {
    const res = await apiClient.post(`/support/${id}/messages`, { message });
    return res.data.data;
  },

  updateStatus: async (id: string, status: string, remarks?: string): Promise<SupportTicket> => {
    const res = await apiClient.patch(`/support/${id}/status`, { status, remarks });
    return res.data.data;
  },

  assign: async (id: string, assignedTo: string): Promise<SupportTicket> => {
    const res = await apiClient.patch(`/support/${id}/assign`, { assignedTo });
    return res.data.data;
  },

  updatePriority: async (id: string, priority: string): Promise<SupportTicket> => {
    const res = await apiClient.patch(`/support/${id}/priority`, { priority });
    return res.data.data;
  },
};
