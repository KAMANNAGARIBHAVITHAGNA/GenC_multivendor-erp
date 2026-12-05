import { Request, Response, NextFunction } from 'express';
import * as inventoryTransactionService from './inventory-transaction.service';
import { sendSuccess } from '../../utils/response.util';

export const createTransaction = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await inventoryTransactionService.createInventoryTransaction({
      ...req.body,
      createdBy: req.user?.id,
    });
    sendSuccess(res, 201, 'Inventory transaction created successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getTransactions = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await inventoryTransactionService.getTransactions(req.query as any);
    sendSuccess(res, 200, 'Transactions retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getTransactionById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await inventoryTransactionService.getTransactionById(req.params.id as string);
    sendSuccess(res, 200, 'Transaction retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getTransactionsByProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await inventoryTransactionService.getTransactionsByProduct(
      req.params.productId as string,
      req.query as any,
    );
    sendSuccess(res, 200, 'Product transactions retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getTransactionsByStore = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await inventoryTransactionService.getTransactionsByStore(
      req.params.storeId as string,
      req.query as any,
    );
    sendSuccess(res, 200, 'Store transactions retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};

export const getTransactionsByInventory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await inventoryTransactionService.getTransactionsByInventory(
      req.params.inventoryId as string,
      req.query as any,
    );
    sendSuccess(res, 200, 'Inventory transactions retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};
