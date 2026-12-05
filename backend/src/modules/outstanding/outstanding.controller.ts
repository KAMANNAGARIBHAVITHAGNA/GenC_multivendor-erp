import { Request, Response, NextFunction } from 'express';
import * as outstandingService from './outstanding.service';
import { sendSuccess } from '../../utils/response.util';

export const createOutstanding = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ledger = await outstandingService.createOutstanding(req.body, req.user);
    sendSuccess(res, 201, 'Outstanding ledger created successfully', ledger);
  } catch (error) {
    next(error);
  }
};

export const getAllOutstanding = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await outstandingService.getAllOutstanding(query);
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

export const getOutstandingById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ledger = await outstandingService.getOutstandingById(req.params.id as string);
    sendSuccess(res, 200, 'Outstanding ledger retrieved successfully', ledger);
  } catch (error) {
    next(error);
  }
};

export const getCustomerOutstandingSummary = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const summary = await outstandingService.getCustomerOutstandingSummary(
      req.params.customerId as string,
    );
    sendSuccess(res, 200, 'Customer outstanding summary retrieved successfully', summary);
  } catch (error) {
    next(error);
  }
};

export const updateOutstanding = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ledger = await outstandingService.updateOutstanding(
      req.params.id as string,
      req.body,
      req.user,
    );
    sendSuccess(res, 200, 'Outstanding ledger updated successfully', ledger);
  } catch (error) {
    next(error);
  }
};

export const updateOutstandingStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ledger = await outstandingService.updateOutstandingStatus(
      req.params.id as string,
      req.body.status,
    );
    sendSuccess(res, 200, 'Outstanding status updated successfully', ledger);
  } catch (error) {
    next(error);
  }
};

export const deleteOutstanding = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await outstandingService.softDeleteOutstanding(req.params.id as string);
    sendSuccess(res, 200, 'Outstanding ledger deleted successfully');
  } catch (error) {
    next(error);
  }
};
