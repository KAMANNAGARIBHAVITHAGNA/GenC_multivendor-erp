import { Router } from 'express';
import * as inventoryTransactionController from './inventory-transaction.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';
import {
  createTransactionSchema,
  getTransactionsQuerySchema,
} from './inventory-transaction.validation';

const router = Router();

// All inventory transaction routes require authentication
router.use(authenticate, authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER));

router.post(
  '/',
  validate(createTransactionSchema),
  inventoryTransactionController.createTransaction,
);
router.get(
  '/',
  validate(getTransactionsQuerySchema),
  inventoryTransactionController.getTransactions,
);
router.get('/:id', inventoryTransactionController.getTransactionById);
router.get(
  '/product/:productId',
  validate(getTransactionsQuerySchema),
  inventoryTransactionController.getTransactionsByProduct,
);
router.get(
  '/store/:storeId',
  validate(getTransactionsQuerySchema),
  inventoryTransactionController.getTransactionsByStore,
);
router.get(
  '/inventory/:inventoryId',
  validate(getTransactionsQuerySchema),
  inventoryTransactionController.getTransactionsByInventory,
);

export const inventoryTransactionRoutes = router;
