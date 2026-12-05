import {
  SupportTicketStatus,
  SupportTicketPriority,
  Prisma,
  Role,
} from '@prisma/client';
import { AppError } from '../../utils/AppError';
import {
  CreateSupportTicketInput,
  SupportTicketMessageInput,
  UpdateSupportTicketStatusInput,
  AssignSupportTicketInput,
  UpdateSupportTicketPriorityInput,
  GetSupportTicketsQuery,
} from './support-ticket.types';
import { notificationService } from '../../services/notification/notification.service';
import { prisma } from '../../lib/prisma';

const generateTicketNumber = async (): Promise<string> => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  let unique = false;
  let attempts = 0;
  let ticketNumber = '';

  while (!unique && attempts < 10) {
    const count = await prisma.supportTicket.count({
      where: { ticketNumber: { startsWith: `TKT-${dateStr}` } },
    });

    // Add randomness/attempts to avoid race conditions if exact same count is read
    const seq = (count + 1 + attempts).toString().padStart(6, '0');
    ticketNumber = `TKT-${dateStr}-${seq}`;

    // Try to find if it exists (pre-check)
    const existing = await prisma.supportTicket.findUnique({ where: { ticketNumber } });
    if (!existing) {
      unique = true;
    } else {
      attempts++;
    }
  }

  if (!unique) {
    throw new AppError('Failed to generate a unique ticket number. Please try again.', 500);
  }

  return ticketNumber;
};

export const createTicket = async (data: CreateSupportTicketInput, userId: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError('User not found', 404);

  if (data.storeId) {
    const store = await prisma.store.findUnique({ where: { id: data.storeId } });
    if (!store) throw new AppError('Store not found', 404);
  }

  // Handle unique constraint safely by retrying the whole creation if needed
  let ticket;
  let attempts = 0;
  while (!ticket && attempts < 5) {
    const ticketNumber = await generateTicketNumber();
    try {
      ticket = await prisma.$transaction(async (tx) => {
        const newTicket = await tx.supportTicket.create({
          data: {
            ticketNumber,
            userId,
            storeId: data.storeId,
            subject: data.subject,
            description: data.description,
            priority: data.priority,
            status: SupportTicketStatus.OPEN,
          },
          include: {
            user: true,
            store: true,
          },
        });

        await tx.supportTicketHistory.create({
          data: {
            ticketId: newTicket.id,
            action: 'CREATED',
            newStatus: SupportTicketStatus.OPEN,
            performedBy: userId,
          },
        });

        return newTicket;
      });
    } catch (error: any) {
      if (error.code === 'P2002' && error.meta?.target?.includes('ticketNumber')) {
        attempts++;
        continue;
      }
      throw error;
    }
  }

  if (!ticket) {
    throw new AppError('Failed to create ticket due to concurrency. Please try again.', 500);
  }

  // Fire event
  notificationService.emit('SupportTicketCreated', {
    ticketId: ticket.id,
    ticketNumber: ticket.ticketNumber,
    subject: ticket.subject,
    priority: ticket.priority,
    creatorName: `${ticket.user.firstName} ${ticket.user.lastName}`,
    creatorEmail: ticket.user.email,
    storeName: ticket.store?.name,
    createdAt: ticket.createdAt.toISOString(),
  });

  return ticket;
};

export const getTickets = async (
  query: GetSupportTicketsQuery,
  userId: string,
  userRole: string,
  onlyMyTickets: boolean,
) => {
  const page = parseInt(query.page || '1', 10);
  const limit = parseInt(query.limit || '10', 10);
  const skip = (page - 1) * limit;

  const where: Prisma.SupportTicketWhereInput = {};

  if (onlyMyTickets) {
    where.userId = userId;
  }

  if (query.status) where.status = query.status;
  if (query.priority) where.priority = query.priority;
  if (query.storeId) where.storeId = query.storeId;
  if (query.assignedTo) where.assignedTo = query.assignedTo;
  if (query.search) {
    where.OR = [
      { ticketNumber: { contains: query.search, mode: 'insensitive' } },
      { subject: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  if (query.startDate && query.endDate) {
    where.createdAt = {
      gte: new Date(query.startDate),
      lte: new Date(query.endDate),
    };
  }

  const [total, tickets] = await Promise.all([
    prisma.supportTicket.count({ where }),
    prisma.supportTicket.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
        store: { select: { id: true, name: true } },
        assignedAdmin: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
  ]);

  return {
    data: tickets,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

export const getTicketDetails = async (id: string, userId: string, userRole: string) => {
  const ticket = await prisma.supportTicket.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, firstName: true, lastName: true, email: true } },
      store: { select: { id: true, name: true } },
      assignedAdmin: { select: { id: true, firstName: true, lastName: true } },
      messages: {
        orderBy: { createdAt: 'asc' },
        include: {
          sender: { select: { id: true, firstName: true, lastName: true, role: true } },
        },
      },
      history: {
        orderBy: { createdAt: 'asc' },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, role: true } },
        },
      },
    },
  });

  if (!ticket) throw new AppError('Ticket not found', 404);

  if (userRole !== Role.ADMIN && ticket.userId !== userId) {
    throw new AppError('Forbidden: You can only view your own tickets', 403);
  }

  return ticket;
};

export const addMessage = async (
  id: string,
  data: SupportTicketMessageInput,
  userId: string,
  userRole: string,
) => {
  const ticket = await prisma.supportTicket.findUnique({ where: { id } });
  if (!ticket) throw new AppError('Ticket not found', 404);

  if (userRole !== Role.ADMIN && ticket.userId !== userId) {
    throw new AppError('Forbidden: You can only reply to your own tickets', 403);
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });

  const result = await prisma.$transaction(async (tx) => {
    const message = await tx.supportTicketMessage.create({
      data: {
        ticketId: id,
        senderId: userId,
        message: data.message,
      },
    });

    await tx.supportTicketHistory.create({
      data: {
        ticketId: id,
        action: 'MESSAGE_ADDED',
        performedBy: userId,
      },
    });

    return message;
  });

  notificationService.emit('SupportTicketReplied', {
    ticketId: ticket.id,
    ticketNumber: ticket.ticketNumber,
    subject: ticket.subject,
    senderName: `${user?.firstName} ${user?.lastName}`,
    senderEmail: user?.email,
    message: data.message,
    createdAt: result.createdAt.toISOString(),
  });

  return result;
};

export const updateStatus = async (
  id: string,
  data: UpdateSupportTicketStatusInput,
  userId: string,
) => {
  const ticket = await prisma.supportTicket.findUnique({ where: { id } });
  if (!ticket) throw new AppError('Ticket not found', 404);

  const oldStatus = ticket.status;
  const newStatus = data.status;

  // State Machine Validation
  const validTransitions: Record<SupportTicketStatus, SupportTicketStatus[]> = {
    [SupportTicketStatus.OPEN]: [SupportTicketStatus.IN_PROGRESS],
    [SupportTicketStatus.IN_PROGRESS]: [SupportTicketStatus.RESOLVED],
    [SupportTicketStatus.RESOLVED]: [SupportTicketStatus.CLOSED, SupportTicketStatus.REOPENED],
    [SupportTicketStatus.REOPENED]: [SupportTicketStatus.IN_PROGRESS],
    [SupportTicketStatus.CLOSED]: [],
  };

  if (!validTransitions[oldStatus].includes(newStatus)) {
    throw new AppError(`Invalid state transition from ${oldStatus} to ${newStatus}`, 409);
  }

  let resolvedAt = ticket.resolvedAt;
  let closedAt = ticket.closedAt;

  if (newStatus === SupportTicketStatus.RESOLVED) resolvedAt = new Date();
  if (newStatus === SupportTicketStatus.CLOSED) closedAt = new Date();
  if (newStatus === SupportTicketStatus.REOPENED) resolvedAt = null;

  return await prisma.$transaction(async (tx) => {
    const updated = await tx.supportTicket.update({
      where: { id },
      data: {
        status: newStatus,
        resolvedAt,
        closedAt,
      },
    });

    await tx.supportTicketHistory.create({
      data: {
        ticketId: id,
        action: 'STATUS_CHANGED',
        oldStatus,
        newStatus,
        performedBy: userId,
        remarks: data.remarks,
      },
    });

    return updated;
  });
};

export const assignTicket = async (id: string, data: AssignSupportTicketInput, userId: string) => {
  const ticket = await prisma.supportTicket.findUnique({ where: { id } });
  if (!ticket) throw new AppError('Ticket not found', 404);

  const adminUser = await prisma.user.findUnique({ where: { id: data.assignedTo } });
  if (!adminUser || adminUser.role !== Role.ADMIN) {
    throw new AppError('Invalid assignment. User must be an ADMIN.', 400);
  }

  return await prisma.$transaction(async (tx) => {
    const updated = await tx.supportTicket.update({
      where: { id },
      data: { assignedTo: data.assignedTo },
    });

    await tx.supportTicketHistory.create({
      data: {
        ticketId: id,
        action: 'ASSIGNED',
        performedBy: userId,
        remarks: `Assigned to ${adminUser.firstName} ${adminUser.lastName}`,
      },
    });

    return updated;
  });
};

export const updatePriority = async (
  id: string,
  data: UpdateSupportTicketPriorityInput,
  userId: string,
) => {
  const ticket = await prisma.supportTicket.findUnique({ where: { id } });
  if (!ticket) throw new AppError('Ticket not found', 404);

  return await prisma.$transaction(async (tx) => {
    const updated = await tx.supportTicket.update({
      where: { id },
      data: { priority: data.priority },
    });

    await tx.supportTicketHistory.create({
      data: {
        ticketId: id,
        action: 'PRIORITY_CHANGED',
        performedBy: userId,
        remarks: `Priority changed from ${ticket.priority} to ${data.priority}`,
      },
    });

    return updated;
  });
};

export const getHistory = async (id: string, userId: string, userRole: string) => {
  const ticket = await prisma.supportTicket.findUnique({ where: { id } });
  if (!ticket) throw new AppError('Ticket not found', 404);
  if (userRole !== Role.ADMIN && ticket.userId !== userId) throw new AppError('Forbidden', 403);

  return await prisma.supportTicketHistory.findMany({
    where: { ticketId: id },
    orderBy: { createdAt: 'asc' },
    include: {
      user: { select: { id: true, firstName: true, lastName: true, role: true } },
    },
  });
};

export const getMessages = async (id: string, userId: string, userRole: string) => {
  const ticket = await prisma.supportTicket.findUnique({ where: { id } });
  if (!ticket) throw new AppError('Ticket not found', 404);
  if (userRole !== Role.ADMIN && ticket.userId !== userId) throw new AppError('Forbidden', 403);

  return await prisma.supportTicketMessage.findMany({
    where: { ticketId: id },
    orderBy: { createdAt: 'asc' },
    include: {
      sender: { select: { id: true, firstName: true, lastName: true, role: true } },
    },
  });
};

export const getSummary = async () => {
  const counts = await prisma.supportTicket.groupBy({
    by: ['status'],
    _count: { _all: true },
  });

  const urgentCounts = await prisma.supportTicket.count({
    where: { priority: SupportTicketPriority.URGENT },
  });

  const summary = {
    totalTickets: 0,
    openTickets: 0,
    inProgressTickets: 0,
    resolvedTickets: 0,
    closedTickets: 0,
    reopenedTickets: 0,
    urgentTickets: urgentCounts,
  };

  counts.forEach((c) => {
    summary.totalTickets += c._count._all;
    if (c.status === SupportTicketStatus.OPEN) summary.openTickets = c._count._all;
    if (c.status === SupportTicketStatus.IN_PROGRESS) summary.inProgressTickets = c._count._all;
    if (c.status === SupportTicketStatus.RESOLVED) summary.resolvedTickets = c._count._all;
    if (c.status === SupportTicketStatus.CLOSED) summary.closedTickets = c._count._all;
    if (c.status === SupportTicketStatus.REOPENED) summary.reopenedTickets = c._count._all;
  });

  return summary;
};
