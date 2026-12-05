import { Request, Response, NextFunction } from 'express';
import * as manufacturerService from './manufacturer.service';
import { sendSuccess } from '../../utils/response.util';

export const createManufacturer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const manufacturer = await manufacturerService.createManufacturer(req.body);
    sendSuccess(res, 201, 'Manufacturer created successfully', manufacturer);
  } catch (error) {
    next(error);
  }
};

export const getAllManufacturers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await manufacturerService.getAllManufacturers(query);
    sendSuccess(res, 200, 'Manufacturers retrieved successfully', result);
  } catch (error) {
    next(error);
  }
};

export const getManufacturerById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const manufacturer = await manufacturerService.getManufacturerById(req.params.id as string);
    sendSuccess(res, 200, 'Manufacturer retrieved successfully', manufacturer);
  } catch (error) {
    next(error);
  }
};

export const updateManufacturer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const manufacturer = await manufacturerService.updateManufacturer(
      req.params.id as string,
      req.body,
    );
    sendSuccess(res, 200, 'Manufacturer updated successfully', manufacturer);
  } catch (error) {
    next(error);
  }
};

export const updateManufacturerStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status } = req.body;
    const manufacturer = await manufacturerService.updateManufacturerStatus(
      req.params.id as string,
      status,
    );
    sendSuccess(res, 200, 'Manufacturer status updated successfully', manufacturer);
  } catch (error) {
    next(error);
  }
};

export const deleteManufacturer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await manufacturerService.softDeleteManufacturer(req.params.id as string);
    sendSuccess(res, 200, 'Manufacturer deleted successfully');
  } catch (error) {
    next(error);
  }
};
