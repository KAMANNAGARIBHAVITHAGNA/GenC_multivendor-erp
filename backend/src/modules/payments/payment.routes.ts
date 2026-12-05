import { Router } from 'express';
import * as paymentController from './payment.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';
import { createPaymentSchema } from './payment.validation';

const router = Router();

router.use(authenticate);

router.post('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), validate(createPaymentSchema), paymentController.createPayment);
router.get('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER, Role.CUSTOMER), paymentController.getAllPayments);

router.get('/customer/:customerId', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER, Role.CUSTOMER), paymentController.getPaymentsByCustomer);
router.get('/store/:storeId', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), paymentController.getPaymentsByStore);
router.get('/order/:orderId', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER, Role.CUSTOMER), paymentController.getPaymentsByOrder);

router.get('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER, Role.CUSTOMER), paymentController.getPaymentById);
router.get('/:id/receipt', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER, Role.CUSTOMER), paymentController.getPaymentReceipt);
router.delete('/:id', authorize(Role.ADMIN), paymentController.deletePayment);

export const paymentRoutes = router;

