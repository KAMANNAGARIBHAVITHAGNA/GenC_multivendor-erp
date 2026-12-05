import { Router } from 'express';
import * as reportsController from './reports.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';
import { baseReportQuerySchema } from './reports.validation';

const router = Router();

// Reports module is read-only, accessible to Admin and Vendor Managers
router.use(authenticate, authorize(Role.ADMIN, Role.VENDOR_MANAGER));

router.get('/sales', validate(baseReportQuerySchema), reportsController.getSales);
router.get('/payments', validate(baseReportQuerySchema), reportsController.getPayments);
router.get('/outstanding', validate(baseReportQuerySchema), reportsController.getOutstanding);
router.get('/inventory', validate(baseReportQuerySchema), reportsController.getInventory);
router.get('/inventory/low-stock', validate(baseReportQuerySchema), reportsController.getLowStock);
router.get('/products', validate(baseReportQuerySchema), reportsController.getProducts);
router.get('/stores', validate(baseReportQuerySchema), reportsController.getStores);
router.get(
  '/customers/:customerId',
  validate(baseReportQuerySchema),
  reportsController.getCustomerHistory,
);
router.get('/pricing/:productId', reportsController.getPriceComparison);

export const reportsRoutes = router;
