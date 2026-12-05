import { Router } from 'express';
import * as supportTicketController from './support-ticket.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';
import {
  createSupportTicketSchema,
  addSupportTicketMessageSchema,
  updateSupportTicketStatusSchema,
  assignSupportTicketSchema,
  updateSupportTicketPrioritySchema,
} from './support-ticket.validation';

const router = Router();

// All support endpoints require authentication
router.use(authenticate);

// User and Admin Endpoints
router.post('/', validate(createSupportTicketSchema), supportTicketController.createTicket);
router.get('/my', supportTicketController.getMyTickets);

// Base Admin Endpoints
router.get('/', authorize(Role.ADMIN), supportTicketController.getTickets);
router.get('/summary', authorize(Role.ADMIN), supportTicketController.getSummary);

// Details (Authorization checked in service)
router.get('/:id', supportTicketController.getTicketDetails);
router.get('/:id/history', supportTicketController.getHistory);
router.get('/:id/messages', supportTicketController.getMessages);

// Reply (Authorization checked in service)
router.post(
  '/:id/messages',
  validate(addSupportTicketMessageSchema),
  supportTicketController.addMessage,
);

// Admin Only Mutations
router.patch(
  '/:id/status',
  authorize(Role.ADMIN),
  validate(updateSupportTicketStatusSchema),
  supportTicketController.updateStatus,
);
router.patch(
  '/:id/assign',
  authorize(Role.ADMIN),
  validate(assignSupportTicketSchema),
  supportTicketController.assignTicket,
);
router.patch(
  '/:id/priority',
  authorize(Role.ADMIN),
  validate(updateSupportTicketPrioritySchema),
  supportTicketController.updatePriority,
);

export const supportRoutes = router;
