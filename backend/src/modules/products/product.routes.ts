import { Router } from 'express';
import * as productController from './product.controller';
import { validate } from '../../middleware/validate.middleware';
import {
  createProductSchema,
  updateProductSchema,
  updateProductStatusSchema,
  confirmProductImportSchema,
} from './product.validation';
import { authenticate, authorize } from '../auth/auth.middleware';
import { Role } from '@prisma/client';
import multer from 'multer';

const uploadExcel = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max for Excel
});

const uploadImages = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 20 }, // 10MB per image, max 20
  fileFilter: (req, file, cb) => {
    if (file.mimetype.match(/^image\/(jpeg|jpg|png|webp)$/)) {
      cb(null, true);
    } else {
      cb(new Error('Only jpg, jpeg, png, and webp are allowed'));
    }
  },
});

const uploadVideos = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 200 * 1024 * 1024, files: 5 }, // 200MB per video, max 5
  fileFilter: (req, file, cb) => {
    if (file.mimetype.match(/^video\/(mp4|mov|avi|quicktime|x-msvideo)$/)) {
      cb(null, true);
    } else {
      cb(new Error('Only mp4, mov, and avi are allowed'));
    }
  },
});

const router = Router();

router.use(authenticate);

router.post('/', authorize(Role.ADMIN, Role.STORE_MANAGER), validate(createProductSchema), productController.createProduct);
router.get('/', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), productController.getAllProducts);
router.get('/:id', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), productController.getProductById);
router.put('/:id', authorize(Role.ADMIN, Role.STORE_MANAGER), validate(updateProductSchema), productController.updateProduct);
router.patch(
  '/:id/status',
  authorize(Role.ADMIN),
  validate(updateProductStatusSchema),
  productController.updateProductStatus,
);
router.delete('/:id', authorize(Role.ADMIN), productController.deleteProduct);

// Catalog routes
router.get('/catalog/list', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), productController.getCatalog);
router.post('/import/preview', authorize(Role.ADMIN, Role.STORE_MANAGER), uploadExcel.single('file'), productController.previewImport);
router.post(
  '/import/confirm',
  authorize(Role.ADMIN, Role.STORE_MANAGER),
  validate(confirmProductImportSchema),
  productController.confirmImport,
);

// Media routes
router.post('/:id/images', authorize(Role.ADMIN, Role.VENDOR_MANAGER), uploadImages.array('files', 20), productController.uploadImages);
router.get('/:id/images', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), productController.getImages);
router.delete('/images/:imageId', authorize(Role.ADMIN, Role.VENDOR_MANAGER), productController.deleteImage);
router.put('/images/:imageId/primary', authorize(Role.ADMIN, Role.VENDOR_MANAGER), productController.setPrimaryImage);
router.put('/images/:imageId/replace', authorize(Role.ADMIN, Role.VENDOR_MANAGER), uploadImages.single('file'), productController.replaceImage);

router.post('/:id/videos', authorize(Role.ADMIN, Role.VENDOR_MANAGER), uploadVideos.array('files', 5), productController.uploadVideos);
router.get('/:id/videos', authorize(Role.ADMIN, Role.VENDOR_MANAGER, Role.STORE_MANAGER), productController.getVideos);
router.delete('/videos/:videoId', authorize(Role.ADMIN, Role.VENDOR_MANAGER), productController.deleteVideo);
router.put('/videos/:videoId/replace', authorize(Role.ADMIN, Role.VENDOR_MANAGER), uploadVideos.single('file'), productController.replaceVideo);

export default router;

