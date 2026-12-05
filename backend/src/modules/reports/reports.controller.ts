import { Request, Response, NextFunction } from 'express';
import * as reportsService from './reports.service';
import { sendSuccess } from '../../utils/response.util';

export const getSales = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await reportsService.getSalesReport(req.query as any);
    sendSuccess(res, 200, 'Sales report retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getPayments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await reportsService.getPaymentReport(req.query as any);
    sendSuccess(res, 200, 'Payment report retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getOutstanding = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await reportsService.getOutstandingReport(req.query as any);
    sendSuccess(res, 200, 'Outstanding report retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getInventory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await reportsService.getInventoryReport(req.query as any, false);
    sendSuccess(res, 200, 'Inventory report retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getLowStock = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await reportsService.getInventoryReport(req.query as any, true);
    sendSuccess(res, 200, 'Low stock report retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getProducts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await reportsService.getProductSalesReport(req.query as any);
    sendSuccess(res, 200, 'Product sales report retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getStores = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await reportsService.getStorePerformanceReport(req.query as any);
    sendSuccess(res, 200, 'Store performance report retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getCustomerHistory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await reportsService.getCustomerPurchaseHistory(
      req.params.customerId as string,
      req.query as any,
    );
    sendSuccess(res, 200, 'Customer purchase history retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getPriceComparison = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await reportsService.getPriceComparisonReport(req.params.productId as string);
    sendSuccess(res, 200, 'Price comparison report retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};
