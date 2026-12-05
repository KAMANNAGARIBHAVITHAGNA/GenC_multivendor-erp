import { Request, Response, NextFunction } from 'express';
import * as customerPricingService from './customer-pricing.service';
import { sendSuccess } from '../../utils/response.util';
import { AppError } from '../../utils/AppError';

export const importPreview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) {
      throw new AppError('Excel file is required', 400);
    }
    const userStoreId = req.user?.role === 'STORE_MANAGER' ? req.user.storeId : null;
    const preview = await customerPricingService.generatePricingPreview(req.file.buffer, userStoreId);
    sendSuccess(res, 200, 'Pricing preview generated successfully', preview);
  } catch (error) {
    next(error);
  }
};

export const importConfirm = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userStoreId = req.user?.role === 'STORE_MANAGER' ? req.user.storeId : null;
    const result = await customerPricingService.confirmPricingImport(req.body, userStoreId);
    sendSuccess(res, 200, 'Pricing imported successfully', result);
  } catch (error) {
    next(error);
  }
};

export const getPricingList = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pricing = await customerPricingService.getPricingList();
    sendSuccess(res, 200, 'Pricing retrieved successfully', pricing);
  } catch (error) {
    next(error);
  }
};

export const getPricingByProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pricing = await customerPricingService.getPricingByProduct(
      req.params.productId as string,
    );
    sendSuccess(res, 200, 'Product pricing retrieved successfully', pricing);
  } catch (error) {
    next(error);
  }
};

export const getPricingByStore = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pricing = await customerPricingService.getPricingByStore(req.params.storeId as string);
    sendSuccess(res, 200, 'Store pricing retrieved successfully', pricing);
  } catch (error) {
    next(error);
  }
};

export const comparePricing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const comparison = await customerPricingService.comparePricing(req.params.productId as string);
    sendSuccess(res, 200, 'Pricing comparison retrieved successfully', comparison);
  } catch (error) {
    next(error);
  }
};
