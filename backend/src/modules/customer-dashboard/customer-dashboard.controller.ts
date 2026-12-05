import { Request, Response, NextFunction } from 'express';
import * as customerDashboardService from './customer-dashboard.service';
import { sendSuccess } from '../../utils/response.util';
import { AppError } from '../../utils/AppError';

export const importPreview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) {
      throw new AppError('Excel file is required', 400);
    }
    const preview = await customerDashboardService.generateExcelPreview(req.file.buffer, (req as any).user);
    sendSuccess(res, 200, 'Excel parsed successfully', preview);
  } catch (error) {
    next(error);
  }
};

export const importConfirm = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await customerDashboardService.confirmExcelUpload(req.body, (req as any).user);
    sendSuccess(res, 200, 'Customer data queued successfully', result);
  } catch (error) {
    next(error);
  }
};

export const syncCustomerData = async (req: Request, res: Response, next: NextFunction) => {
  try {
    let { storeId } = req.body;
    const user = (req as any).user;
    if (user?.role === 'STORE_MANAGER') {
      storeId = user.storeId;
    }
    if (!storeId) {
      throw new AppError('storeId is required', 400);
    }
    const syncedBy = user?.id;
    const result = await customerDashboardService.executeSync(storeId as string, syncedBy);
    sendSuccess(res, 200, 'Customer data synced successfully', result);
  } catch (error) {
    next(error);
  }
};

export const uploadAttachment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) {
      throw new AppError('File is required', 400);
    }
    const attachment = await customerDashboardService.uploadCustomerAttachment(
      req.params.customerId as string,
      req.file,
    );
    sendSuccess(res, 201, 'Attachment uploaded successfully', attachment);
  } catch (error) {
    next(error);
  }
};

export const deleteAttachment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await customerDashboardService.deleteCustomerAttachment(req.params.id as string);
    sendSuccess(res, 200, 'Attachment deleted successfully');
  } catch (error) {
    next(error);
  }
};

export const getCustomerDashboard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dashboard = await customerDashboardService.getCustomerDashboardData(
      req.params.customerId as string,
    );
    sendSuccess(res, 200, 'Customer dashboard retrieved successfully', dashboard);
  } catch (error) {
    next(error);
  }
};
