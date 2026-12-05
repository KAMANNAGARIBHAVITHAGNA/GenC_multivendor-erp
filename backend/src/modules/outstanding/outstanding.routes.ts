import { Router } from 'express';
import * as outstandingController from './outstanding.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';
import {
  createOutstandingSchema,
  updateOutstandingSchema,
  updateOutstandingStatusSchema,
} from './outstanding.validation';

const router = Router();

router.use(authenticate);

router.post('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), validate(createOutstandingSchema), outstandingController.createOutstanding);
router.get('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), outstandingController.getAllOutstanding);
router.get('/customer/:customerId', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER, Role.CUSTOMER), outstandingController.getCustomerOutstandingSummary);
router.get('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), outstandingController.getOutstandingById);
router.put('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), validate(updateOutstandingSchema), outstandingController.updateOutstanding);
router.patch(
  '/:id/status',
  authorize(Role.ADMIN),
  validate(updateOutstandingStatusSchema),
  outstandingController.updateOutstandingStatus,
);
router.delete('/:id', authorize(Role.ADMIN), outstandingController.deleteOutstanding);

export const outstandingRoutes = router;

