import { Request, Response, NextFunction } from 'express';
import * as customerService from './customer.service';
import { sendSuccess } from '../../utils/response.util';

export const createCustomer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const customer = await customerService.createCustomer(req.body);
    sendSuccess(res, 201, 'Customer created successfully', customer);
  } catch (error) {
    next(error);
  }
};

export const getAllCustomers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await customerService.getAllCustomers(query);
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

export const getCustomerById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const customer = await customerService.getCustomerById(req.params.id as string);
    sendSuccess(res, 200, 'Customer retrieved successfully', customer);
  } catch (error) {
    next(error);
  }
};

export const updateCustomer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const customer = await customerService.updateCustomer(req.params.id as string, req.body);
    sendSuccess(res, 200, 'Customer updated successfully', customer);
  } catch (error) {
    next(error);
  }
};

export const updateCustomerStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const customer = await customerService.updateCustomerStatus(
      req.params.id as string,
      req.body.status,
    );
    sendSuccess(res, 200, 'Customer status updated successfully', customer);
  } catch (error) {
    next(error);
  }
};

export const deleteCustomer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await customerService.softDeleteCustomer(req.params.id as string);
    sendSuccess(res, 200, 'Customer deleted successfully');
  } catch (error) {
    next(error);
  }
};

export const previewCustomerImport = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) throw new Error('Excel file is required');
    const result = await customerService.previewCustomerImport(req.file.buffer, (req as any).user);
    sendSuccess(res, 200, 'Customer import preview generated successfully', result);
  } catch (error) {
    next(error);
  }
};

export const confirmCustomerImport = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data } = req.body;
    const result = await customerService.confirmCustomerImport(data, (req as any).user);
    sendSuccess(res, 201, 'Customers imported successfully', result);
  } catch (error) {
    next(error);
  }
};
