import { Router } from 'express';
import * as categoryController from './category.controller';
import { validate } from '../../middleware/validate.middleware';
import {
  createCategorySchema,
  updateCategorySchema,
  updateCategoryStatusSchema,
} from './category.validation';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.post('/', authorize(Role.ADMIN), validate(createCategorySchema), categoryController.createCategory);
router.get('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), categoryController.getAllCategories);
router.get('/tree', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), categoryController.getCategoryTree);
router.get('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), categoryController.getCategoryById);
router.put('/:id', authorize(Role.ADMIN), validate(updateCategorySchema), categoryController.updateCategory);
router.patch(
  '/:id/status',
  authorize(Role.ADMIN),
  validate(updateCategoryStatusSchema),
  categoryController.updateCategoryStatus,
);
router.delete('/:id', authorize(Role.ADMIN), categoryController.deleteCategory);

export default router;
