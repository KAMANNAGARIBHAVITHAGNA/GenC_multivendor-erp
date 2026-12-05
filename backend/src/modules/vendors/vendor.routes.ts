import { Router } from 'express';
import * as vendorController from './vendor.controller';
import { validate } from '../../middleware/validate.middleware';
import {
  createVendorSchema,
  updateVendorSchema,
  updateVendorStatusSchema,
} from './vendor.validation';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';

const router = Router();

// All vendor routes require authentication
router.use(authenticate);

// CRUD — Admin only for create/delete; Vendor Manager can read/update own
router.post('/', authorize(Role.ADMIN), validate(createVendorSchema), vendorController.createVendor);
router.get('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER), vendorController.getAllVendors);
router.get('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER), vendorController.getVendorById);
router.put('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER), validate(updateVendorSchema), vendorController.updateVendor);
router.patch(
  '/:id/status',
  authorize(Role.ADMIN),
  validate(updateVendorStatusSchema),
  vendorController.updateVendorStatus,
);
router.delete('/:id', authorize(Role.ADMIN), vendorController.deleteVendor);

export default router;

