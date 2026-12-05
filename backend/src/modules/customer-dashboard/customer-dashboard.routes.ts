import { Router } from 'express';
import multer from 'multer';
import * as customerDashboardController from './customer-dashboard.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';
import { confirmExcelUploadSchema } from './customer-dashboard.validation';

const router = Router();

// Multer config
const storage = multer.memoryStorage(); // We use memory storage to parse excel or pass to StorageService buffer
const upload = multer({ storage });

router.use(authenticate, authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER));

router.post('/import/preview', upload.single('file'), customerDashboardController.importPreview);
router.post(
  '/import/confirm',
  validate(confirmExcelUploadSchema),
  customerDashboardController.importConfirm,
);

router.post('/sync', customerDashboardController.syncCustomerData);

router.post(
  '/:customerId/attachments',
  upload.single('file'),
  customerDashboardController.uploadAttachment,
);
router.delete('/attachments/:id', customerDashboardController.deleteAttachment);

router.get('/:customerId', customerDashboardController.getCustomerDashboard);

export const customerDashboardRoutes = router;
