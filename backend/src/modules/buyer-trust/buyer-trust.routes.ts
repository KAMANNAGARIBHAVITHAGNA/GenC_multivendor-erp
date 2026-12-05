import { Router } from 'express';
import * as buyerTrustController from './buyer-trust.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';
import { updateTrustStatusSchema, getBuyerTrustQuerySchema } from './buyer-trust.validation';

const router = Router();

router.use(authenticate);

// System-wide statistics — Admin only
router.get(
  '/stats/overview',
  authorize(Role.ADMIN),
  buyerTrustController.getTrustStats,
);

// List flagged buyers — staff roles (scoped)
router.get(
  '/',
  authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER),
  validate(getBuyerTrustQuerySchema),
  buyerTrustController.getFlaggedBuyers,
);

// Get trust profile summary — accessible to all staff roles + CUSTOMER (own only)
router.get(
  '/:customerId',
  authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER, Role.CUSTOMER),
  buyerTrustController.getTrustProfile,
);

// Full cross-vendor debt breakdown — Admin only
router.get(
  '/:customerId/detail',
  authorize(Role.ADMIN),
  buyerTrustController.getTrustDetail,
);

// Manual status override — Admin only
router.patch(
  '/:customerId/status',
  authorize(Role.ADMIN),
  validate(updateTrustStatusSchema),
  buyerTrustController.updateTrustStatus,
);

export const buyerTrustRoutes = router;
