import { Router } from 'express';
import * as exportController from './export.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';
import { exportQuerySchema } from './export.validation';

const router = Router();

// Export module is read-only, accessible to Admin, Vendor Managers, and Store Managers (strictly store-scoped)
router.use(authenticate, authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER));

router.get('/customers', validate(exportQuerySchema), exportController.exportCustomers);
router.get('/products', validate(exportQuerySchema), exportController.exportProducts);
router.get('/inventory', validate(exportQuerySchema), exportController.exportInventory);
router.get('/pricing', validate(exportQuerySchema), exportController.exportPricing);
router.get('/orders', validate(exportQuerySchema), exportController.exportOrders);
router.get('/payments', validate(exportQuerySchema), exportController.exportPayments);
router.get('/outstanding', validate(exportQuerySchema), exportController.exportOutstanding);

// Reports wrapper
router.get('/sales-report', validate(exportQuerySchema), exportController.exportSalesReport);
router.get(
  '/inventory-report',
  validate(exportQuerySchema),
  exportController.exportInventoryReport,
);
router.get('/payment-report', validate(exportQuerySchema), exportController.exportPaymentReport);
router.get(
  '/outstanding-report',
  validate(exportQuerySchema),
  exportController.exportOutstandingReport,
);

export const exportRoutes = router;
