import { Router } from 'express';
import * as customerController from './customer.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';
import multer from 'multer';
import {
  createCustomerSchema,
  updateCustomerSchema,
  updateCustomerStatusSchema,
} from './customer.validation';

const uploadExcel = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

const router = Router();

router.use(authenticate);

// Import routes (must precede /:id)
router.post(
  '/import/preview',
  authorize(Role.ADMIN, Role.STORE_MANAGER),
  uploadExcel.single('file'),
  customerController.previewCustomerImport,
);
router.post(
  '/import/confirm',
  authorize(Role.ADMIN, Role.STORE_MANAGER),
  customerController.confirmCustomerImport,
);

router.post('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), validate(createCustomerSchema), customerController.createCustomer);
router.get('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), customerController.getAllCustomers);
router.get('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER, Role.CUSTOMER), customerController.getCustomerById);
router.put('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER), validate(updateCustomerSchema), customerController.updateCustomer);
router.patch(
  '/:id/status',
  authorize(Role.ADMIN),
  validate(updateCustomerStatusSchema),
  customerController.updateCustomerStatus,
);
router.delete('/:id', authorize(Role.ADMIN), customerController.deleteCustomer);

export const customerRoutes = router;

