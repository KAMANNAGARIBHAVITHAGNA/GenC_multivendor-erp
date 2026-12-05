import { Router } from 'express';
import * as pricingController from './pricing.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';
import {
  createPricingSchema,
  updatePricingSchema,
  updatePricingStatusSchema,
} from './pricing.validation';

const router = Router();

router.use(authenticate);

router.post('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), validate(createPricingSchema), pricingController.createPricing);
router.get('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), pricingController.getAllPricing);
router.get('/compare/:productId', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), pricingController.comparePricing);
router.get('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), pricingController.getPricingById);
router.put('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), validate(updatePricingSchema), pricingController.updatePricing);
router.patch(
  '/:id/status',
  authorize(Role.ADMIN),
  validate(updatePricingStatusSchema),
  pricingController.updatePricingStatus,
);
router.delete('/:id', authorize(Role.ADMIN, Role.STORE_MANAGER), pricingController.deletePricing);

export const pricingRoutes = router;

