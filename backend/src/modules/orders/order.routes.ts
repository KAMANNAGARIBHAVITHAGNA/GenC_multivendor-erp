import { Router } from 'express';
import * as orderController from './order.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';
import { createOrderSchema, updateOrderStatusSchema } from './order.validation';

const router = Router();

router.use(authenticate);

router.post('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), validate(createOrderSchema), orderController.createOrder);
router.get('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER, Role.CUSTOMER), orderController.getAllOrders);
router.get('/customer/:customerId', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER, Role.CUSTOMER), orderController.getOrdersByCustomer);
router.get('/store/:storeId', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), orderController.getOrdersByStore);
router.get('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER, Role.CUSTOMER), orderController.getOrderById);
router.patch('/:id/status', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), validate(updateOrderStatusSchema), orderController.updateOrderStatus);

router.patch('/:id/confirm', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), orderController.confirmOrderHandler);
router.get('/:id/shipping-label', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), orderController.generateShippingLabelHandler);

export const orderRoutes = router;

