import { Request, Response, NextFunction } from 'express';
import * as dashboardService from './dashboard.service';
import { sendSuccess } from '../../utils/response.util';

const getStoreScope = (req: Request): string | null => {
  if (req.user?.role === 'STORE_MANAGER' && req.user.storeId) {
    return req.user.storeId;
  }
  // Admin can optionally filter by storeId via query if provided
  if (req.query?.storeId && typeof req.query.storeId === 'string') {
    return req.query.storeId;
  }
  return null;
};

export const getSummary = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = getStoreScope(req);
    const data = await dashboardService.getDashboardSummary(storeId);
    sendSuccess(res, 200, 'Dashboard summary retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getSales = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = getStoreScope(req);
    const data = await dashboardService.getSalesData(storeId);
    sendSuccess(res, 200, 'Sales data retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = getStoreScope(req);
    const data = await dashboardService.getOrderTrends(storeId);
    sendSuccess(res, 200, 'Order trends retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getPayments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = getStoreScope(req);
    const data = await dashboardService.getPaymentStats(storeId);
    sendSuccess(res, 200, 'Payment stats retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getOutstanding = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = getStoreScope(req);
    const data = await dashboardService.getOutstandingStats(storeId);
    sendSuccess(res, 200, 'Outstanding stats retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getInventory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = getStoreScope(req);
    const data = await dashboardService.getInventoryStats(storeId);
    sendSuccess(res, 200, 'Inventory stats retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getTopProducts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = getStoreScope(req);
    const data = await dashboardService.getTopProducts(storeId);
    sendSuccess(res, 200, 'Top products retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};
