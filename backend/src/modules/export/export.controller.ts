import { Request, Response, NextFunction } from 'express';
import * as exportService from './export.service';

const sendExportResponse = (
  res: Response,
  exportData: { buffer: Buffer; contentType: string; extension: string },
  filenamePrefix: string,
) => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `${filenamePrefix}_${timestamp}.${exportData.extension}`;

  res.setHeader('Content-Type', exportData.contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(exportData.buffer);
};

const getScopedQuery = (req: Request) => {
  const query = { ...(req.query as any) };
  if (req.user?.role === 'STORE_MANAGER' && req.user.storeId) {
    // HARD OVERRIDE storeId so Store Manager can NEVER download data from any other store
    query.storeId = req.user.storeId;
  }
  return query;
};

export const exportCustomers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await exportService.exportCustomers(getScopedQuery(req));
    sendExportResponse(res, data, 'Customers');
  } catch (error) {
    next(error);
  }
};

export const exportProducts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await exportService.exportProducts(getScopedQuery(req));
    sendExportResponse(res, data, 'Products');
  } catch (error) {
    next(error);
  }
};

export const exportInventory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await exportService.exportInventory(getScopedQuery(req));
    sendExportResponse(res, data, 'Inventory');
  } catch (error) {
    next(error);
  }
};

export const exportPricing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await exportService.exportPricing(getScopedQuery(req));
    sendExportResponse(res, data, 'Pricing');
  } catch (error) {
    next(error);
  }
};

export const exportOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await exportService.exportOrders(getScopedQuery(req));
    sendExportResponse(res, data, 'Orders');
  } catch (error) {
    next(error);
  }
};

export const exportPayments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await exportService.exportPayments(getScopedQuery(req));
    sendExportResponse(res, data, 'Payments');
  } catch (error) {
    next(error);
  }
};

export const exportOutstanding = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await exportService.exportOutstanding(getScopedQuery(req));
    sendExportResponse(res, data, 'Outstanding');
  } catch (error) {
    next(error);
  }
};

export const exportSalesReport = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await exportService.exportSalesReport(getScopedQuery(req));
    sendExportResponse(res, data, 'Sales_Report');
  } catch (error) {
    next(error);
  }
};

export const exportInventoryReport = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await exportService.exportInventoryReport(getScopedQuery(req));
    sendExportResponse(res, data, 'Inventory_Report');
  } catch (error) {
    next(error);
  }
};

export const exportPaymentReport = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await exportService.exportPaymentReport(getScopedQuery(req));
    sendExportResponse(res, data, 'Payment_Report');
  } catch (error) {
    next(error);
  }
};

export const exportOutstandingReport = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await exportService.exportOutstandingReport(getScopedQuery(req));
    sendExportResponse(res, data, 'Outstanding_Report');
  } catch (error) {
    next(error);
  }
};
