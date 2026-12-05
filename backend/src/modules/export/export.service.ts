import { ExportQuery } from './export.types';
import * as reportsService from '../reports/reports.service';
import * as ExcelJS from 'exceljs';
import { writeToString } from 'fast-csv';
import { prisma } from '../../lib/prisma';

// Helper to generate memory buffer for the export
export const generateExportBuffer = async (
  sheetName: string,
  headers: string[],
  rows: any[][],
  format: 'xlsx' | 'csv' = 'xlsx',
): Promise<{ buffer: Buffer; contentType: string; extension: string }> => {
  if (format === 'csv') {
    return new Promise((resolve, reject) => {
      writeToString([headers, ...rows], { headers: false })
        .then((data) => {
          resolve({
            buffer: Buffer.from(data, 'utf-8'),
            contentType: 'text/csv',
            extension: 'csv',
          });
        })
        .catch(reject);
    });
  }

  // Fallback to xlsx
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName.substring(0, 31)); // Excel limits sheet names to 31 chars

  sheet.addRow(headers);
  rows.forEach((row) => sheet.addRow(row));

  // Auto-fit columns
  sheet.columns.forEach((column) => {
    let maxLength = 0;
    column.eachCell?.({ includeEmpty: true }, (cell) => {
      const columnLength = cell.value ? cell.value.toString().length : 10;
      if (columnLength > maxLength) maxLength = columnLength;
    });
    column.width = maxLength < 10 ? 10 : maxLength + 2;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return {
    buffer: Buffer.from(buffer),
    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    extension: 'xlsx',
  };
};

export const exportCustomers = async (query: ExportQuery) => {
  const where: any = {};
  if (query.customerId) where.id = query.customerId;
  if (query.city) where.city = query.city;
  if (query.status) where.status = query.status;
  if (query.storeId) {
    where.OR = [
      { outstandings: { some: { storeId: query.storeId } } },
      { orders: { some: { storeId: query.storeId } } },
    ];
  }

  const customers = await prisma.customer.findMany({ where });

  const headers = [
    'Customer Code',
    'Name',
    'Phone',
    'Email',
    'City',
    'Status',
    'Credit Limit',
    'Created At',
  ];
  const rows = customers.map((c) => [
    c.customerCode,
    c.name,
    c.phone,
    c.email,
    c.city,
    c.status,
    c.creditLimit,
    c.createdAt.toISOString(),
  ]);

  return generateExportBuffer('Customers', headers, rows, query.format);
};

export const exportProducts = async (query: ExportQuery) => {
  const where: any = {};
  if (query.storeId) {
    where.OR = [
      { storeId: query.storeId },
      { inventory: { some: { storeId: query.storeId } } },
      { pricing: { some: { storeId: query.storeId } } },
    ];
  }

  const products = await prisma.product.findMany({
    where,
    include: {
      category: { select: { name: true } },
      brand: { select: { name: true } },
      manufacturer: { select: { name: true } },
    },
  });

  const headers = ['Product', 'SKU', 'Brand', 'Category', 'Manufacturer', 'HSN', 'GST', 'Status'];
  const rows = products.map((p) => [
    p.name,
    p.sku,
    p.brand?.name || 'N/A',
    p.category.name,
    p.manufacturer?.name || 'N/A',
    p.hsnCode,
    p.gstPercentage,
    p.status,
  ]);

  return generateExportBuffer('Products', headers, rows, query.format);
};

export const exportInventory = async (query: ExportQuery) => {
  const inventories = await prisma.inventory.findMany({
    where: {
      ...(query.storeId && { storeId: query.storeId }),
    },
    include: {
      product: { select: { name: true, sku: true } },
      store: { select: { name: true } },
    },
  });

  const headers = ['Store', 'Product', 'SKU', 'Quantity', 'Minimum Stock', 'Status'];
  const rows = inventories.map((i) => [
    i.store.name,
    i.product.name,
    i.product.sku,
    i.quantity,
    i.minimumStock,
    i.status,
  ]);

  return generateExportBuffer('Inventory', headers, rows, query.format);
};

export const exportPricing = async (query: ExportQuery) => {
  const pricing = await prisma.pricing.findMany({
    where: {
      ...(query.storeId && { storeId: query.storeId }),
    },
    include: {
      product: { select: { name: true, sku: true } },
      store: { select: { name: true } },
    },
  });

  const headers = ['Store', 'Product', 'SKU', 'MRP', 'Selling Price', 'Effective Date', 'Status'];
  const rows = pricing.map((p) => [
    p.store.name,
    p.product.name,
    p.product.sku,
    p.mrp,
    p.sellingPrice,
    p.effectiveFrom?.toISOString() || 'N/A',
    p.status,
  ]);

  return generateExportBuffer('Pricing', headers, rows, query.format);
};

export const exportOrders = async (query: ExportQuery) => {
  const where: any = {};
  if (query.storeId) where.storeId = query.storeId;
  if (query.customerId) where.customerId = query.customerId;
  if (query.startDate) where.createdAt = { gte: new Date(query.startDate) };
  if (query.endDate) {
    where.createdAt = where.createdAt || {};
    where.createdAt.lte = new Date(query.endDate);
  }

  const orders = await prisma.order.findMany({
    where,
    include: {
      customer: { select: { name: true } },
      store: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const headers = [
    'Order Number',
    'Customer',
    'Store',
    'Order Date',
    'Total Amount',
    'Payment Status',
    'Order Status',
  ];
  const rows = orders.map((o) => [
    o.orderNumber,
    o.customer.name,
    o.store.name,
    o.createdAt.toISOString(),
    o.totalAmount,
    o.paymentStatus,
    o.orderStatus,
  ]);

  return generateExportBuffer('Orders', headers, rows, query.format);
};

export const exportPayments = async (query: ExportQuery) => {
  const where: any = {};
  if (query.storeId) where.storeId = query.storeId;
  if (query.customerId) where.customerId = query.customerId;
  if (query.startDate) where.createdAt = { gte: new Date(query.startDate) };
  if (query.endDate) {
    where.createdAt = where.createdAt || {};
    where.createdAt.lte = new Date(query.endDate);
  }

  const payments = await prisma.payment.findMany({
    where,
    include: {
      customer: { select: { name: true } },
      store: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const headers = [
    'Payment Number',
    'Customer',
    'Store',
    'Payment Method',
    'Amount',
    'Reference Number',
    'Date',
  ];
  const rows = payments.map((p) => [
    p.paymentNumber,
    p.customer.name,
    p.store.name,
    p.paymentMethod,
    p.amount,
    p.referenceNumber || 'N/A',
    p.createdAt.toISOString(),
  ]);

  return generateExportBuffer('Payments', headers, rows, query.format);
};

export const exportOutstanding = async (query: ExportQuery) => {
  const where: any = {};
  if (query.storeId) where.storeId = query.storeId;
  if (query.customerId) where.customerId = query.customerId;

  const outstandings = await prisma.customerOutstanding.findMany({
    where,
    include: {
      customer: { select: { name: true } },
      store: { select: { name: true } },
    },
    orderBy: { totalOutstanding: 'desc' },
  });

  const headers = [
    'Customer',
    'Store',
    'Outstanding',
    'Total Paid',
    'Last Payment',
    'Credit Limit Used',
  ];
  const rows = outstandings.map((o) => [
    o.customer.name,
    o.store.name,
    o.totalOutstanding,
    o.totalPaid,
    o.lastPaymentDate?.toISOString() || 'N/A',
    o.creditLimitUsed,
  ]);

  return generateExportBuffer('Outstanding', headers, rows, query.format);
};

// Report Wrappers
export const exportSalesReport = async (query: ExportQuery) => {
  const report = await reportsService.getSalesReport(query);

  const headers = [
    'Date Period',
    'Total Orders',
    'Total Sales',
    'Total Discount',
    'Total Tax',
    'Net Sales',
  ];

  const rows: any[][] = [];

  Object.keys(report.daily).forEach((day) => {
    const r = report.daily[day];
    rows.push([day, r.orders, r.sales, r.discount, r.tax, r.netSales]);
  });

  return generateExportBuffer('Sales Report', headers, rows, query.format);
};

export const exportInventoryReport = async (query: ExportQuery) => {
  const report = await reportsService.getInventoryReport(query, false);
  const headers = ['Store', 'Product', 'SKU', 'Category', 'Quantity', 'Minimum Stock', 'Status'];
  const rows = report.data.map((i) => [
    i.store,
    i.product,
    i.sku,
    i.category,
    i.quantity,
    i.minimumStock,
    i.status,
  ]);
  return generateExportBuffer('Inventory Report', headers, rows, query.format);
};

export const exportPaymentReport = async (query: ExportQuery) => {
  const report = await reportsService.getPaymentReport(query);
  const headers = [
    'Payment Number',
    'Customer',
    'Store',
    'Payment Method',
    'Amount',
    'Reference Number',
    'Date',
  ];
  const rows = report.data.map((p) => [
    p.paymentNumber,
    p.customer,
    p.store,
    p.paymentMethod,
    p.amount,
    p.referenceNumber || 'N/A',
    p.paymentDate.toISOString(),
  ]);
  return generateExportBuffer('Payment Report', headers, rows, query.format);
};

export const exportOutstandingReport = async (query: ExportQuery) => {
  const report = await reportsService.getOutstandingReport(query);
  const headers = [
    'Customer',
    'Store',
    'Total Outstanding',
    'Total Paid',
    'Credit Limit Used',
    'Last Payment Date',
  ];
  const rows = report.data.map((o) => [
    o.customer,
    o.store,
    o.totalOutstanding,
    o.totalPaid,
    o.creditLimitUsed,
    o.lastPaymentDate?.toISOString() || 'N/A',
  ]);
  return generateExportBuffer('Outstanding Report', headers, rows, query.format);
};
