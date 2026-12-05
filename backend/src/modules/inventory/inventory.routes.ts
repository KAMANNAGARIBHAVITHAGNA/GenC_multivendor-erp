import { Router } from 'express';
import * as inventoryController from './inventory.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';
import {
  createInventorySchema,
  updateInventorySchema,
  updateInventoryStatusSchema,
} from './inventory.validation';

const router = Router();

router.use(authenticate);

router.post('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), validate(createInventorySchema), inventoryController.createInventory);
router.get('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), inventoryController.getAllInventory);
router.get('/low-stock', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), inventoryController.getLowStockInventory);
router.get('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), inventoryController.getInventoryById);
router.put('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), validate(updateInventorySchema), inventoryController.updateInventory);
router.patch(
  '/:id/status',
  authorize(Role.ADMIN),
  validate(updateInventoryStatusSchema),
  inventoryController.updateInventoryStatus,
);
router.delete('/:id', authorize(Role.ADMIN), inventoryController.deleteInventory);

export const inventoryRoutes = router;

