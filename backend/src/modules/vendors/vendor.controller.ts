import { Request, Response, NextFunction } from 'express';
import * as vendorService from './vendor.service';
import { sendSuccess } from '../../utils/response.util';

export const createVendor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const vendor = await vendorService.createVendor(req.body);
    sendSuccess(res, 201, 'Vendor created successfully', vendor);
  } catch (error) {
    next(error);
  }
};

export const getAllVendors = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await vendorService.getAllVendors(query);
    sendSuccess(res, 200, 'Vendors retrieved successfully', result);
  } catch (error) {
    next(error);
  }
};

export const getVendorById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const vendor = await vendorService.getVendorById(req.params.id as string);
    sendSuccess(res, 200, 'Vendor retrieved successfully', vendor);
  } catch (error) {
    next(error);
  }
};

export const updateVendor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const vendor = await vendorService.updateVendor(req.params.id as string, req.body);
    sendSuccess(res, 200, 'Vendor updated successfully', vendor);
  } catch (error) {
    next(error);
  }
};

export const updateVendorStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status } = req.body;
    const vendor = await vendorService.updateVendorStatus(req.params.id as string, status);
    sendSuccess(res, 200, 'Vendor status updated successfully', vendor);
  } catch (error) {
    next(error);
  }
};

export const deleteVendor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await vendorService.softDeleteVendor(req.params.id as string);
    sendSuccess(res, 200, 'Vendor deleted successfully');
  } catch (error) {
    next(error);
  }
};
