import { Router } from 'express';
import * as dashboardController from './dashboard.controller';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';

const router = Router();

// Dashboard is read-only, accessible to staff roles
router.use(authenticate, authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER));

router.get('/summary', dashboardController.getSummary);
router.get('/sales', dashboardController.getSales);
router.get('/orders', dashboardController.getOrders);
router.get('/payments', dashboardController.getPayments);
router.get('/outstanding', dashboardController.getOutstanding);
router.get('/inventory', dashboardController.getInventory);
router.get('/top-products', dashboardController.getTopProducts);

export const dashboardRoutes = router;
