import { Router } from 'express';
import multer from 'multer';
import * as customerPricingController from './customer-pricing.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';
import { confirmPricingImportSchema } from './customer-pricing.validation';

const router = Router();

const storage = multer.memoryStorage();
const upload = multer({ storage });

router.use(authenticate, authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER));

router.get('/', customerPricingController.getPricingList);

router.post('/import/preview', upload.single('file'), customerPricingController.importPreview);
router.post(
  '/import/confirm',
  validate(confirmPricingImportSchema),
  customerPricingController.importConfirm,
);

router.get('/product/:productId', customerPricingController.getPricingByProduct);
router.get('/store/:storeId', customerPricingController.getPricingByStore);
router.get('/compare/:productId', customerPricingController.comparePricing);

export const customerPricingRoutes = router;
