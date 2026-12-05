import { Router } from 'express';
import * as manufacturerController from './manufacturer.controller';
import { validate } from '../../middleware/validate.middleware';
import {
  createManufacturerSchema,
  updateManufacturerSchema,
  updateManufacturerStatusSchema,
} from './manufacturer.validation';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.post('/', authorize(Role.ADMIN), validate(createManufacturerSchema), manufacturerController.createManufacturer);
router.get('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), manufacturerController.getAllManufacturers);
router.get('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), manufacturerController.getManufacturerById);
router.put('/:id', authorize(Role.ADMIN), validate(updateManufacturerSchema), manufacturerController.updateManufacturer);
router.patch(
  '/:id/status',
  authorize(Role.ADMIN),
  validate(updateManufacturerStatusSchema),
  manufacturerController.updateManufacturerStatus,
);
router.delete('/:id', authorize(Role.ADMIN), manufacturerController.deleteManufacturer);

export default router;

