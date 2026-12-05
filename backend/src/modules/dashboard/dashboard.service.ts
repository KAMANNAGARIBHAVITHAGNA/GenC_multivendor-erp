import { prisma } from '../../lib/prisma';

export const getDashboardSummary = async (storeId?: string | null) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (storeId) {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { id: true, name: true, code: true },
    });

    const [
      totalProducts,
      todaysOrders,
      todaysSalesResult,
      todaysPaymentsResult,
      totalOutstandingResult,
      lowStockCount,
    ] = await Promise.all([
      prisma.product.count({
        where: {
          status: 'ACTIVE',
          OR: [
            { storeId },
            { inventory: { some: { storeId } } },
            { pricing: { some: { storeId } } },
          ],
        },
      }),
      prisma.order.count({ where: { storeId, createdAt: { gte: today } } }),
      prisma.order.aggregate({
        where: { storeId, createdAt: { gte: today } },
        _sum: { totalAmount: true },
      }),
      prisma.payment.aggregate({
        where: { storeId, createdAt: { gte: today } },
        _sum: { amount: true },
      }),
      prisma.customerOutstanding.aggregate({
        where: { storeId },
        _sum: { totalOutstanding: true },
      }),
      prisma.inventory
        .count({
          where: {
            storeId,
            quantity: { lte: prisma.inventory.fields.minimumStock },
          },
        })
        .catch(async () => {
          const allInv = await prisma.inventory.findMany({
            where: { storeId },
            select: { quantity: true, minimumStock: true },
          });
          return allInv.filter((inv) => inv.quantity <= inv.minimumStock).length;
        }),
    ]);

    return {
      isStoreView: true,
      storeName: store?.name || 'My Store',
      storeCode: store?.code || '',
      totalProducts,
      todaysOrders,
      todaysSales: todaysSalesResult._sum.totalAmount || 0,
      todaysPayments: todaysPaymentsResult._sum.amount || 0,
      totalOutstanding: totalOutstandingResult._sum.totalOutstanding || 0,
      lowStockProducts: lowStockCount,
    };
  }

  const [
    totalVendors,
    totalStores,
    totalProducts,
    totalCustomers,
    todaysOrders,
    todaysSalesResult,
    todaysPaymentsResult,
    totalOutstandingResult,
    lowStockCount,
  ] = await Promise.all([
    prisma.vendor.count({ where: { status: 'ACTIVE' } }),
    prisma.store.count({ where: { status: 'ACTIVE' } }),
    prisma.product.count({ where: { status: 'ACTIVE' } }),
    prisma.customer.count({ where: { status: 'ACTIVE' } }),
    prisma.order.count({ where: { createdAt: { gte: today } } }),
    prisma.order.aggregate({
      where: { createdAt: { gte: today } },
      _sum: { totalAmount: true },
    }),
    prisma.payment.aggregate({
      where: { createdAt: { gte: today } },
      _sum: { amount: true },
    }),
    prisma.customerOutstanding.aggregate({
      _sum: { totalOutstanding: true },
    }),
    prisma.inventory
      .count({
        where: {
          quantity: { lte: prisma.inventory.fields.minimumStock },
        },
      })
      .catch(async () => {
        // Fallback if field reference fails on some Prisma versions
        const allInv = await prisma.inventory.findMany({
          select: { quantity: true, minimumStock: true },
        });
        return allInv.filter((inv) => inv.quantity <= inv.minimumStock).length;
      }),
  ]);

  return {
    isStoreView: false,
    totalVendors,
    totalStores,
    totalProducts,
    totalCustomers,
    todaysOrders,
    todaysSales: todaysSalesResult._sum.totalAmount || 0,
    todaysPayments: todaysPaymentsResult._sum.amount || 0,
    totalOutstanding: totalOutstandingResult._sum.totalOutstanding || 0,
    lowStockProducts: lowStockCount,
  };
};

export const getSalesData = async (storeId?: string | null) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const whereClause: any = { createdAt: { gte: thirtyDaysAgo } };
  if (storeId) whereClause.storeId = storeId;

  const orders = await prisma.order.findMany({
    where: whereClause,
    select: { createdAt: true, totalAmount: true },
  });

  const daily: Record<string, number> = {};
  const weekly: Record<string, number> = {};
  const monthly: Record<string, number> = {};

  orders.forEach((order) => {
    const d = order.createdAt;
    const dayKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const weekKey = `${d.getFullYear()}-W${Math.ceil(d.getDate() / 7)}`;
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

    daily[dayKey] = (daily[dayKey] || 0) + order.totalAmount;
    weekly[weekKey] = (weekly[weekKey] || 0) + order.totalAmount;
    monthly[monthKey] = (monthly[monthKey] || 0) + order.totalAmount;
  });

  return { daily, weekly, monthly };
};

export const getOrderTrends = async (storeId?: string | null) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const whereClause: any = { createdAt: { gte: thirtyDaysAgo } };
  if (storeId) whereClause.storeId = storeId;

  const orders = await prisma.order.findMany({
    where: whereClause,
    select: { createdAt: true, id: true },
  });

  const daily: Record<string, number> = {};
  orders.forEach((order) => {
    const d = order.createdAt;
    const dayKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    daily[dayKey] = (daily[dayKey] || 0) + 1;
  });

  return { dailyTrends: daily };
};

export const getPaymentStats = async (storeId?: string | null) => {
  const whereClause: any = {};
  if (storeId) whereClause.storeId = storeId;

  const grouped = await prisma.payment.groupBy({
    by: ['paymentMethod'],
    where: whereClause,
    _sum: { amount: true },
    _count: { id: true },
  });

  return grouped.map((g) => ({
    method: g.paymentMethod,
    totalAmount: g._sum.amount || 0,
    count: g._count.id,
  }));
};

export const getOutstandingStats = async (storeId?: string | null) => {
  const whereClause: any = {};
  if (storeId) whereClause.storeId = storeId;

  const totalRes = await prisma.customerOutstanding.aggregate({
    where: whereClause,
    _sum: { totalOutstanding: true },
  });

  const topCustomers = await prisma.customerOutstanding.findMany({
    where: whereClause,
    orderBy: { totalOutstanding: 'desc' },
    take: 10,
    include: { customer: { select: { name: true, customerCode: true } } },
  });

  const storeWise = await prisma.customerOutstanding.groupBy({
    by: ['storeId'],
    where: whereClause,
    _sum: { totalOutstanding: true },
  });

  // Resolve store names
  const stores = await prisma.store.findMany({
    where: { id: { in: storeWise.map((s) => s.storeId) } },
  });
  const storeMap = new Map(stores.map((s) => [s.id, s.name]));

  return {
    totalOutstanding: totalRes._sum.totalOutstanding || 0,
    topCustomers: topCustomers.map((c) => ({
      name: c.customer.name,
      code: c.customer.customerCode,
      amount: c.totalOutstanding,
    })),
    storeWise: storeWise.map((s) => ({
      storeId: s.storeId,
      storeName: storeMap.get(s.storeId) || 'Unknown',
      amount: s._sum.totalOutstanding || 0,
    })),
  };
};

export const getInventoryStats = async (storeId?: string | null) => {
  const whereClause: any = {};
  if (storeId) whereClause.storeId = storeId;

  const allInv = await prisma.inventory.findMany({
    where: whereClause,
    include: { product: { select: { name: true, sku: true } }, store: { select: { name: true } } },
  });

  const lowStock = allInv.filter((i) => i.quantity <= i.minimumStock && i.quantity > 0);
  const outOfStock = allInv.filter((i) => i.quantity <= 0);
  const totalQuantity = allInv.reduce((sum, i) => sum + i.quantity, 0);

  return {
    totalQuantity,
    lowStockCount: lowStock.length,
    outOfStockCount: outOfStock.length,
    lowStockItems: lowStock.slice(0, 20).map((i) => ({
      product: i.product.name,
      sku: i.product.sku,
      store: i.store.name,
      quantity: i.quantity,
      min: i.minimumStock,
    })),
    outOfStockItems: outOfStock.slice(0, 20).map((i) => ({
      product: i.product.name,
      sku: i.product.sku,
      store: i.store.name,
      quantity: i.quantity,
      min: i.minimumStock,
    })),
  };
};

export const getTopProducts = async (storeId?: string | null) => {
  const whereClause: any = {};
  if (storeId) whereClause.order = { storeId };

  const top = await prisma.orderItem.groupBy({
    by: ['productId'],
    where: whereClause,
    _sum: { quantity: true, total: true },
    orderBy: { _sum: { quantity: 'desc' } },
    take: 10,
  });

  const products = await prisma.product.findMany({
    where: { id: { in: top.map((t) => t.productId) } },
    select: { id: true, name: true, sku: true, category: { select: { name: true } } },
  });

  const prodMap = new Map(products.map((p) => [p.id, p]));

  return top.map((t) => {
    const p = prodMap.get(t.productId);
    return {
      productId: t.productId,
      name: p?.name,
      sku: p?.sku,
      category: p?.category.name,
      quantitySold: t._sum.quantity || 0,
      totalRevenue: t._sum.total || 0,
    };
  });
};
