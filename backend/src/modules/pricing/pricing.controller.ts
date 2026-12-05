import { Request, Response, NextFunction } from 'express';
import * as pricingService from './pricing.service';
import { sendSuccess } from '../../utils/response.util';

export const createPricing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pricing = await pricingService.createPricing(req.body, req.user);
    sendSuccess(res, 201, 'Pricing created successfully', pricing);
  } catch (error) {
    next(error);
  }
};

export const getAllPricing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await pricingService.getAllPricing(query, req.user);
    res.status(200).json({
      success: true,
      data: result.data,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getPricingById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pricing = await pricingService.getPricingById(req.params.id as string);
    sendSuccess(res, 200, 'Pricing retrieved successfully', pricing);
  } catch (error) {
    next(error);
  }
};

export const updatePricing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pricing = await pricingService.updatePricing(req.params.id as string, req.body, req.user);
    sendSuccess(res, 200, 'Pricing updated successfully', pricing);
  } catch (error) {
    next(error);
  }
};

export const updatePricingStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pricing = await pricingService.updatePricingStatus(
      req.params.id as string,
      req.body.status,
    );
    sendSuccess(res, 200, 'Pricing status updated successfully', pricing);
  } catch (error) {
    next(error);
  }
};

export const deletePricing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await pricingService.softDeletePricing(req.params.id as string, req.user);
    sendSuccess(res, 200, 'Pricing deleted successfully');
  } catch (error) {
    next(error);
  }
};

export const comparePricing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const comparison = await pricingService.comparePricing(req.params.productId as string);
    sendSuccess(res, 200, 'Pricing comparison retrieved successfully', comparison);
  } catch (error) {
    next(error);
  }
};
