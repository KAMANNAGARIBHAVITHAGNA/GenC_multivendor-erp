import { Request, Response, NextFunction } from 'express';
import * as inventoryService from './inventory.service';
import { sendSuccess } from '../../utils/response.util';

export const createInventory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const inventory = await inventoryService.createInventory(req.body);
    sendSuccess(res, 201, 'Inventory created successfully', inventory);
  } catch (error) {
    next(error);
  }
};

export const getAllInventory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await inventoryService.getAllInventory(query);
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

export const getInventoryById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const inventory = await inventoryService.getInventoryById(req.params.id as string);
    sendSuccess(res, 200, 'Inventory retrieved successfully', inventory);
  } catch (error) {
    next(error);
  }
};

export const updateInventory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const inventory = await inventoryService.updateInventory(req.params.id as string, req.body);
    sendSuccess(res, 200, 'Inventory updated successfully', inventory);
  } catch (error) {
    next(error);
  }
};

export const updateInventoryStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const inventory = await inventoryService.updateInventoryStatus(
      req.params.id as string,
      req.body.status,
    );
    sendSuccess(res, 200, 'Inventory status updated successfully', inventory);
  } catch (error) {
    next(error);
  }
};

export const deleteInventory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await inventoryService.softDeleteInventory(req.params.id as string);
    sendSuccess(res, 200, 'Inventory deleted successfully');
  } catch (error) {
    next(error);
  }
};

export const getLowStockInventory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await inventoryService.getLowStockInventory();
    sendSuccess(res, 200, 'Low stock inventory retrieved successfully', data);
  } catch (error) {
    next(error);
  }
};
