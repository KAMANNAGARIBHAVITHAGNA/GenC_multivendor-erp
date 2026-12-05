import { Request, Response, NextFunction } from 'express';
import * as storeService from './store.service';
import { sendSuccess } from '../../utils/response.util';

export const createStore = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = await storeService.createStore(req.body);
    sendSuccess(res, 201, 'Store created successfully', store);
  } catch (error) {
    next(error);
  }
};

export const getAllStores = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await storeService.getAllStores(query);
    sendSuccess(res, 200, 'Stores retrieved successfully', result);
  } catch (error) {
    next(error);
  }
};

export const getStoreById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = await storeService.getStoreById(req.params.id as string);
    sendSuccess(res, 200, 'Store retrieved successfully', store);
  } catch (error) {
    next(error);
  }
};

export const updateStore = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const store = await storeService.updateStore(req.params.id as string, req.body);
    sendSuccess(res, 200, 'Store updated successfully', store);
  } catch (error) {
    next(error);
  }
};

export const updateStoreStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status } = req.body;
    const store = await storeService.updateStoreStatus(req.params.id as string, status);
    sendSuccess(res, 200, 'Store status updated successfully', store);
  } catch (error) {
    next(error);
  }
};

export const deleteStore = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await storeService.softDeleteStore(req.params.id as string);
    sendSuccess(res, 200, 'Store deleted successfully');
  } catch (error) {
    next(error);
  }
};

export const updateStoreRegistrationPayment = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const store = await storeService.updateStoreRegistrationPayment(
      req.params.id as string,
      req.body.registrationPaymentStatus,
    );
    sendSuccess(res, 200, 'Store registration payment status updated successfully', store);
  } catch (error) {
    next(error);
  }
};

export const resetManagerPassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await storeService.resetStoreManagerPassword(
      req.params.id as string,
      req.body.password,
    );
    sendSuccess(res, 200, result.message, result);
  } catch (error) {
    next(error);
  }
};

