import { Prisma, OrderStatus, PaymentMethod } from '@prisma/client';
import { BaseReportQuery } from './reports.types';
import { comparePricing } from '../customer-pricing/customer-pricing.service';
import { prisma } from '../../lib/prisma';

// Helper to build Date filters
const buildDateFilter = (query: BaseReportQuery) => {
  const filter: any = {};
  if (query.startDate) filter.gte = new Date(query.startDate);
  if (query.endDate) filter.lte = new Date(query.endDate);
  return Object.keys(filter).length > 0 ? filter : undefined;
};

// 1. Sales Report
export const getSalesReport = async (query: BaseReportQuery) => {
  const where: Prisma.OrderWhereInput = {};

  const dateFilter = buildDateFilter(query);
  if (dateFilter) where.createdAt = dateFilter;
  if (query.storeId) where.storeId = query.storeId;
  if (query.customerId) where.customerId = query.customerId;
  if (query.orderStatus) where.orderStatus = query.orderStatus as OrderStatus;

  const orders = await prisma.order.findMany({
    where,
    select: { createdAt: true, totalAmount: true, discount: true, tax: true },
  });

  const daily: Record<string, any> = {};
  const weekly: Record<string, any> = {};
  const monthly: Record<string, any> = {};

  let totalOrders = 0;
  let totalSales = 0;
  let totalDiscount = 0;
  let totalTax = 0;

  orders.forEach((order) => {
    totalOrders++;
    totalSales += order.totalAmount;
    totalDiscount += order.discount;
    totalTax += order.tax;

    const d = order.createdAt;
    const dayKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const weekKey = `${d.getFullYear()}-W${Math.ceil(d.getDate() / 7)}`;
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

    const updateGroup = (group: Record<string, any>, key: string) => {
      if (!group[key]) group[key] = { orders: 0, sales: 0, discount: 0, tax: 0, netSales: 0 };
      group[key].orders++;
      group[key].sales += order.totalAmount;
      group[key].discount += order.discount;
      group[key].tax += order.tax;
      group[key].netSales += order.totalAmount - order.tax;
    };

    updateGroup(daily, dayKey);
    updateGroup(weekly, weekKey);
    updateGroup(monthly, monthKey);
  });

  return {
    summary: {
      totalOrders,
      totalSales,
      totalDiscount,
      totalTax,
      netSales: totalSales - totalTax,
    },
    daily,
    weekly,
    monthly,
  };
};

// 2. Payment Report
export const getPaymentReport = async (query: BaseReportQuery) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 50;
  const skip = (page - 1) * limit;

  const where: Prisma.PaymentWhereInput = {};
  const dateFilter = buildDateFilter(query);
  if (dateFilter) where.createdAt = dateFilter;
  if (query.storeId) where.storeId = query.storeId;
  if (query.customerId) where.customerId = query.customerId;
  if (query.paymentMethod) where.paymentMethod = query.paymentMethod as PaymentMethod;

  const [total, payments] = await Promise.all([
    prisma.payment.count({ where }),
    prisma.payment.findMany({
      where,
      skip,
      take: limit,
      include: {
        customer: { select: { name: true, customerCode: true } },
        store: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return {
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    data: payments.map((p) => ({
      paymentNumber: p.paymentNumber,
      customer: p.customer.name,
      customerCode: p.customer.customerCode,
      store: p.store.name,
      paymentMethod: p.paymentMethod,
      amount: p.amount,
      referenceNumber: p.referenceNumber,
      paymentDate: p.createdAt,
    })),
  };
};

// 3. Outstanding Report
export const getOutstandingReport = async (query: BaseReportQuery) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 50;
  const skip = (page - 1) * limit;

  const where: Prisma.CustomerOutstandingWhereInput = {};
  if (query.storeId) where.storeId = query.storeId;
  if (query.customerId) where.customerId = query.customerId;

  const [total, outstandings] = await Promise.all([
    prisma.customerOutstanding.count({ where }),
    prisma.customerOutstanding.findMany({
      where,
      skip,
      take: limit,
      include: {
        customer: { select: { name: true, customerCode: true } },
        store: { select: { name: true } },
      },
      orderBy: { totalOutstanding: 'desc' },
    }),
  ]);

  return {
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    data: outstandings.map((o) => ({
      customer: o.customer.name,
      customerCode: o.customer.customerCode,
      store: o.store.name,
      totalOutstanding: o.totalOutstanding,
      totalPaid: o.totalPaid,
      creditLimitUsed: o.creditLimitUsed,
      lastPaymentDate: o.lastPaymentDate,
    })),
  };
};

// 4 & 5. Inventory & Low Stock Report
export const getInventoryReport = async (query: BaseReportQuery, onlyLowStock: boolean = false) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 50;
  const skip = (page - 1) * limit;

  const where: Prisma.InventoryWhereInput = {};
  if (query.storeId) where.storeId = query.storeId;
  if (query.productId) where.productId = query.productId;

  if (query.categoryId || query.brandId) {
    where.product = {};
    if (query.categoryId) where.product.categoryId = query.categoryId;
    if (query.brandId) where.product.brandId = query.brandId;
  }

  // Workaround for `quantity <= minimumStock` which is not directly supported natively in all Prisma versions as field-to-field comparison inside `where` without raw queries.
  // Assuming a generic report where we pull records and filter, or if using a Raw query.
  // For safety and compatibility without raw SQL: We will fetch and filter if onlyLowStock is true and pagination becomes tricky, but we'll use a hack if we can't.
  // Let's just fetch all matching constraints if lowStock is needed and paginate manually, since field comparison in standard findMany where is limited.

  if (onlyLowStock) {
    const allMatching = await prisma.inventory.findMany({
      where,
      include: {
        product: { select: { name: true, sku: true, category: { select: { name: true } } } },
        store: { select: { name: true } },
      },
    });

    const lowStockItems = allMatching.filter((i) => i.quantity <= i.minimumStock);
    const paginated = lowStockItems.slice(skip, skip + limit);

    return {
      meta: {
        total: lowStockItems.length,
        page,
        limit,
        totalPages: Math.ceil(lowStockItems.length / limit),
      },
      data: paginated.map((i) => ({
        store: i.store.name,
        product: i.product.name,
        sku: i.product.sku,
        category: i.product.category.name,
        quantity: i.quantity,
        minimumStock: i.minimumStock,
        status: i.status,
      })),
    };
  }

  const [total, inventories] = await Promise.all([
    prisma.inventory.count({ where }),
    prisma.inventory.findMany({
      where,
      skip,
      take: limit,
      include: {
        product: { select: { name: true, sku: true, category: { select: { name: true } } } },
        store: { select: { name: true } },
      },
      orderBy: { quantity: 'asc' },
    }),
  ]);

  return {
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    data: inventories.map((i) => ({
      store: i.store.name,
      product: i.product.name,
      sku: i.product.sku,
      category: i.product.category.name,
      quantity: i.quantity,
      minimumStock: i.minimumStock,
      status: i.status,
    })),
  };
};

// 6. Product Sales Report
export const getProductSalesReport = async (query: BaseReportQuery) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 50;

  const orderWhere: Prisma.OrderWhereInput = {};
  const dateFilter = buildDateFilter(query);
  if (dateFilter) orderWhere.createdAt = dateFilter;
  if (query.storeId) orderWhere.storeId = query.storeId;

  // Find orders matching criteria
  const orders = await prisma.order.findMany({
    where: orderWhere,
    select: { id: true },
  });

  const orderIds = orders.map((o) => o.id);

  // Group OrderItems
  const topItems = await prisma.orderItem.groupBy({
    by: ['productId'],
    where: { orderId: { in: orderIds } },
    _sum: { quantity: true, total: true },
    orderBy: { _sum: { quantity: 'desc' } },
  });

  const total = topItems.length;
  const paginatedItems = topItems.slice((page - 1) * limit, page * limit);

  const productIds = paginatedItems.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, name: true, sku: true },
  });
  const productMap = new Map(products.map((p) => [p.id, p]));

  return {
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    data: paginatedItems.map((item) => {
      const p = productMap.get(item.productId);
      const quantitySold = item._sum.quantity || 0;
      const revenue = item._sum.total || 0;
      return {
        product: p?.name,
        sku: p?.sku,
        quantitySold,
        revenue,
        averageSellingPrice: quantitySold > 0 ? revenue / quantitySold : 0,
      };
    }),
  };
};

// 7. Store Performance Report
export const getStorePerformanceReport = async (query: BaseReportQuery) => {
  const stores = await prisma.store.findMany({
    where: query.storeId ? { id: query.storeId } : undefined,
    select: { id: true, name: true },
  });

  const results = await Promise.all(
    stores.map(async (store) => {
      const orderWhere: Prisma.OrderWhereInput = { storeId: store.id };
      const dateFilter = buildDateFilter(query);
      if (dateFilter) orderWhere.createdAt = dateFilter;

      const [ordersAgg, outstandingAgg, customersAgg] = await Promise.all([
        prisma.order.aggregate({
          where: orderWhere,
          _sum: { totalAmount: true },
          _count: { id: true },
        }),
        prisma.customerOutstanding.aggregate({
          where: { storeId: store.id },
          _sum: { totalOutstanding: true },
        }),
        prisma.order.groupBy({
          by: ['customerId'],
          where: orderWhere,
        }),
      ]);

      return {
        store: store.name,
        totalOrders: ordersAgg._count.id,
        totalRevenue: ordersAgg._sum.totalAmount || 0,
        outstanding: outstandingAgg._sum.totalOutstanding || 0,
        totalCustomers: customersAgg.length,
      };
    }),
  );

  return { data: results };
};

// 8. Customer Purchase History
export const getCustomerPurchaseHistory = async (customerId: string, query: BaseReportQuery) => {
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    select: { name: true, customerCode: true, phone: true },
  });

  if (!customer) throw new Error('Customer not found');

  const dateFilter = buildDateFilter(query);

  const [orders, payments, outstandings] = await Promise.all([
    prisma.order.findMany({
      where: { customerId, ...(dateFilter && { createdAt: dateFilter }) },
      orderBy: { createdAt: 'desc' },
      include: {
        orderItems: {
          include: { product: { select: { name: true, sku: true } } },
        },
        store: { select: { name: true } },
      },
    }),
    prisma.payment.findMany({
      where: { customerId, ...(dateFilter && { createdAt: dateFilter }) },
      orderBy: { createdAt: 'desc' },
      include: { store: { select: { name: true } } },
    }),
    prisma.customerOutstanding.findMany({
      where: { customerId },
      include: { store: { select: { name: true } } },
    }),
  ]);

  const productsPurchased = new Map<string, any>();
  orders.forEach((o) => {
    o.orderItems.forEach((item) => {
      if (!productsPurchased.has(item.productId)) {
        productsPurchased.set(item.productId, {
          product: item.product.name,
          sku: item.product.sku,
          totalQuantity: 0,
          totalSpent: 0,
        });
      }
      const p = productsPurchased.get(item.productId);
      p.totalQuantity += item.quantity;
      p.totalSpent += item.total;
    });
  });

  return {
    customer,
    outstandingSummary: outstandings.map((o) => ({
      store: o.store.name,
      totalOutstanding: o.totalOutstanding,
      totalPaid: o.totalPaid,
    })),
    orders: orders.map((o) => ({
      orderNumber: o.orderNumber,
      store: o.store.name,
      totalAmount: o.totalAmount,
      date: o.createdAt,
      items: o.orderItems.length,
    })),
    payments: payments.map((p) => ({
      paymentNumber: p.paymentNumber,
      store: p.store.name,
      amount: p.amount,
      method: p.paymentMethod,
      date: p.createdAt,
    })),
    productsPurchased: Array.from(productsPurchased.values()).sort(
      (a, b) => b.totalQuantity - a.totalQuantity,
    ),
  };
};

// 9. Price Comparison Report
export const getPriceComparisonReport = async (productId: string) => {
  // Reusing existing logic from pricing module
  return await comparePricing(productId);
};
