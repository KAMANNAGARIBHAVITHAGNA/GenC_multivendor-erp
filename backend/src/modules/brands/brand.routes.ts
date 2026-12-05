import { Router } from 'express';
import * as brandController from './brand.controller';
import { validate } from '../../middleware/validate.middleware';
import { createBrandSchema, updateBrandSchema, updateBrandStatusSchema } from './brand.validation';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.post('/', authorize(Role.ADMIN), validate(createBrandSchema), brandController.createBrand);
router.get('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), brandController.getAllBrands);
router.get('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), brandController.getBrandById);
router.put('/:id', authorize(Role.ADMIN), validate(updateBrandSchema), brandController.updateBrand);
router.patch('/:id/status', authorize(Role.ADMIN), validate(updateBrandStatusSchema), brandController.updateBrandStatus);
router.delete('/:id', authorize(Role.ADMIN), brandController.deleteBrand);

export default router;

