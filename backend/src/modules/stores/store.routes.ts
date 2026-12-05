import { Router } from 'express';
import * as storeController from './store.controller';
import { validate } from '../../middleware/validate.middleware';
import {
  createStoreSchema,
  updateStoreSchema,
  updateStoreStatusSchema,
  updateStoreRegistrationPaymentSchema,
  resetManagerPasswordSchema,
} from './store.validation';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.post('/', authorize(Role.ADMIN), validate(createStoreSchema), storeController.createStore);
router.get('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), storeController.getAllStores);
router.get('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), storeController.getStoreById);
router.put('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER), validate(updateStoreSchema), storeController.updateStore);
router.patch('/:id/status', authorize(Role.ADMIN), validate(updateStoreStatusSchema), storeController.updateStoreStatus);
router.patch(
  '/:id/registration-payment',
  authorize(Role.ADMIN),
  validate(updateStoreRegistrationPaymentSchema),
  storeController.updateStoreRegistrationPayment,
);
router.post(
  '/:id/reset-manager-password',
  authorize(Role.ADMIN),
  validate(resetManagerPasswordSchema),
  storeController.resetManagerPassword,
);
router.delete('/:id', authorize(Role.ADMIN), storeController.deleteStore);

export default router;

