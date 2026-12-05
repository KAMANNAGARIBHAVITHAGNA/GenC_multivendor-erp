import { Request, Response, NextFunction } from 'express';
import * as brandService from './brand.service';
import { sendSuccess } from '../../utils/response.util';

export const createBrand = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const brand = await brandService.createBrand(req.body);
    sendSuccess(res, 201, 'Brand created successfully', brand);
  } catch (error) {
    next(error);
  }
};

export const getAllBrands = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await brandService.getAllBrands(query);
    sendSuccess(res, 200, 'Brands retrieved successfully', result);
  } catch (error) {
    next(error);
  }
};

export const getBrandById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const brand = await brandService.getBrandById(req.params.id as string);
    sendSuccess(res, 200, 'Brand retrieved successfully', brand);
  } catch (error) {
    next(error);
  }
};

export const updateBrand = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const brand = await brandService.updateBrand(req.params.id as string, req.body);
    sendSuccess(res, 200, 'Brand updated successfully', brand);
  } catch (error) {
    next(error);
  }
};

export const updateBrandStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status } = req.body;
    const brand = await brandService.updateBrandStatus(req.params.id as string, status);
    sendSuccess(res, 200, 'Brand status updated successfully', brand);
  } catch (error) {
    next(error);
  }
};

export const deleteBrand = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await brandService.softDeleteBrand(req.params.id as string);
    sendSuccess(res, 200, 'Brand deleted successfully');
  } catch (error) {
    next(error);
  }
};
