import { Request, Response, NextFunction } from 'express';
import * as supportTicketService from './support-ticket.service';
import { sendSuccess } from '../../utils/response.util';

export const createTicket = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id as string;
    const ticket = await supportTicketService.createTicket(req.body, userId);
    sendSuccess(res, 201, 'Support ticket created successfully', ticket);
  } catch (error) {
    next(error);
  }
};

export const getTickets = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id as string;
    const userRole = req.user?.role as string;
    const result = await supportTicketService.getTickets(req.query as any, userId, userRole, false);
    res.status(200).json({
      success: true,
      data: result.data,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMyTickets = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id as string;
    const userRole = req.user?.role as string;
    const result = await supportTicketService.getTickets(req.query as any, userId, userRole, true);
    res.status(200).json({
      success: true,
      data: result.data,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getTicketDetails = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id as string;
    const userRole = req.user?.role as string;
    const ticket = await supportTicketService.getTicketDetails(
      req.params.id as string,
      userId,
      userRole,
    );
    sendSuccess(res, 200, 'Ticket retrieved successfully', ticket);
  } catch (error) {
    next(error);
  }
};

export const addMessage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id as string;
    const userRole = req.user?.role as string;
    const message = await supportTicketService.addMessage(
      req.params.id as string,
      req.body,
      userId,
      userRole,
    );
    sendSuccess(res, 201, 'Message added successfully', message);
  } catch (error) {
    next(error);
  }
};

export const updateStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id as string;
    const ticket = await supportTicketService.updateStatus(
      req.params.id as string,
      req.body,
      userId,
    );
    sendSuccess(res, 200, 'Ticket status updated successfully', ticket);
  } catch (error) {
    next(error);
  }
};

export const assignTicket = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id as string;
    const ticket = await supportTicketService.assignTicket(
      req.params.id as string,
      req.body,
      userId,
    );
    sendSuccess(res, 200, 'Ticket assigned successfully', ticket);
  } catch (error) {
    next(error);
  }
};

export const updatePriority = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id as string;
    const ticket = await supportTicketService.updatePriority(
      req.params.id as string,
      req.body,
      userId,
    );
    sendSuccess(res, 200, 'Ticket priority updated successfully', ticket);
  } catch (error) {
    next(error);
  }
};

export const getHistory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id as string;
    const userRole = req.user?.role as string;
    const history = await supportTicketService.getHistory(
      req.params.id as string,
      userId,
      userRole,
    );
    sendSuccess(res, 200, 'Ticket history retrieved successfully', history);
  } catch (error) {
    next(error);
  }
};

export const getMessages = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id as string;
    const userRole = req.user?.role as string;
    const messages = await supportTicketService.getMessages(
      req.params.id as string,
      userId,
      userRole,
    );
    sendSuccess(res, 200, 'Ticket messages retrieved successfully', messages);
  } catch (error) {
    next(error);
  }
};

export const getSummary = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const summary = await supportTicketService.getSummary();
    sendSuccess(res, 200, 'Ticket summary retrieved successfully', summary);
  } catch (error) {
    next(error);
  }
};
