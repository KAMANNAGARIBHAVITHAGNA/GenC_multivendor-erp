import { Request, Response, NextFunction } from 'express';
import * as productService from './product.service';
import { sendSuccess } from '../../utils/response.util';

export const createProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await productService.createProduct(req.body, req.user);
    sendSuccess(res, 201, 'Product created successfully', product);
  } catch (error) {
    next(error);
  }
};

export const getAllProducts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await productService.getAllProducts(query, req.user);
    sendSuccess(res, 200, 'Products retrieved successfully', result);
  } catch (error) {
    next(error);
  }
};

export const getProductById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await productService.getProductById(req.params.id as string);
    sendSuccess(res, 200, 'Product retrieved successfully', product);
  } catch (error) {
    next(error);
  }
};

export const updateProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await productService.updateProduct(req.params.id as string, req.body, req.user);
    sendSuccess(res, 200, 'Product updated successfully', product);
  } catch (error) {
    next(error);
  }
};

export const updateProductStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status } = req.body;
    const product = await productService.updateProductStatus(req.params.id as string, status);
    sendSuccess(res, 200, 'Product status updated successfully', product);
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await productService.softDeleteProduct(req.params.id as string);
    sendSuccess(res, 200, 'Product deleted successfully');
  } catch (error) {
    next(error);
  }
};

export const getCatalog = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await productService.getCatalog(query);
    sendSuccess(res, 200, 'Catalog retrieved successfully', result);
  } catch (error) {
    next(error);
  }
};

export const previewImport = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) throw new Error('Excel file is required');
    const result = await productService.previewCatalogImport(req.file.buffer);
    sendSuccess(res, 200, 'Import preview generated successfully', result);
  } catch (error) {
    next(error);
  }
};

export const confirmImport = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data } = req.body;
    const result = await productService.confirmCatalogImport(data, (req as any).user);
    sendSuccess(res, 201, 'Products imported successfully', result);
  } catch (error) {
    next(error);
  }
};

export const uploadImages = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.files || (req.files as Express.Multer.File[]).length === 0) {
      throw new Error('Images are required');
    }
    const images = await productService.uploadProductImages(
      req.params.id as string,
      req.files as Express.Multer.File[],
    );
    sendSuccess(res, 201, 'Images uploaded successfully', images);
  } catch (error) {
    next(error);
  }
};

export const getImages = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const images = await productService.getProductImages(req.params.id as string);
    sendSuccess(res, 200, 'Images retrieved successfully', images);
  } catch (error) {
    next(error);
  }
};

export const deleteImage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await productService.deleteProductImage(req.params.imageId as string);
    sendSuccess(res, 200, 'Image deleted successfully');
  } catch (error) {
    next(error);
  }
};

export const uploadVideos = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.files || (req.files as Express.Multer.File[]).length === 0) {
      throw new Error('Videos are required');
    }
    const videos = await productService.uploadProductVideos(
      req.params.id as string,
      req.files as Express.Multer.File[],
    );
    sendSuccess(res, 201, 'Videos uploaded successfully', videos);
  } catch (error) {
    next(error);
  }
};

export const getVideos = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const videos = await productService.getProductVideos(req.params.id as string);
    sendSuccess(res, 200, 'Videos retrieved successfully', videos);
  } catch (error) {
    next(error);
  }
};

export const deleteVideo = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await productService.deleteProductVideo(req.params.videoId as string);
    sendSuccess(res, 200, 'Video deleted successfully');
  } catch (error) {
    next(error);
  }
};

export const setPrimaryImage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await productService.setPrimaryImage(req.params.imageId as string);
    sendSuccess(res, 200, 'Primary image updated successfully');
  } catch (error) {
    next(error);
  }
};

export const replaceImage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) throw new Error('Image file is required');
    const image = await productService.replaceProductImage(req.params.imageId as string, req.file);
    sendSuccess(res, 200, 'Image replaced successfully', image);
  } catch (error) {
    next(error);
  }
};

export const replaceVideo = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) throw new Error('Video file is required');
    const video = await productService.replaceProductVideo(req.params.videoId as string, req.file);
    sendSuccess(res, 200, 'Video replaced successfully', video);
  } catch (error) {
    next(error);
  }
};
