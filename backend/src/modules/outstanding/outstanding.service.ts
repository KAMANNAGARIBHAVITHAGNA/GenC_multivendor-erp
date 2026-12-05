import { OutstandingStatus, CustomerStatus, StoreStatus } from '@prisma/client';
import { AppError } from '../../utils/AppError';
import {
  CreateOutstandingInput,
  UpdateOutstandingInput,
  GetOutstandingQuery,
} from './outstanding.types';
import { prisma } from '../../lib/prisma';
import { recalculateTrustProfile } from '../buyer-trust/buyer-trust.service';

export const createOutstanding = async (data: CreateOutstandingInput, user?: any) => {
  if (user?.role === 'STORE_MANAGER' && user.storeId) {
    if (data.storeId && data.storeId !== user.storeId) {
      throw new AppError('Forbidden: You can only record outstanding balances for your own store.', 403);
    }
    data.storeId = user.storeId;
  }

  const customer = await prisma.customer.findUnique({ where: { id: data.customerId } });
  if (!customer) throw new AppError('Customer not found', 404);
  if (customer.status !== CustomerStatus.ACTIVE) throw new AppError('Customer is inactive', 400);

  const store = await prisma.store.findUnique({ where: { id: data.storeId } });
  if (!store) throw new AppError('Store not found', 404);
  if (store.status !== StoreStatus.ACTIVE) throw new AppError('Store is inactive', 400);

  if (
    customer.creditLimit > 0 &&
    data.totalOutstanding &&
    data.totalOutstanding > customer.creditLimit
  ) {
    throw new AppError(
      `Total Outstanding cannot exceed Customer's credit limit of ${customer.creditLimit}`,
      400,
    );
  }

  const result = await prisma.customerOutstanding.create({
    data: {
      ...data,
      lastPaymentDate: data.lastPaymentDate ? new Date(data.lastPaymentDate) : undefined,
    },
  });

  // Recalculate trust profile after creating outstanding (fire-and-forget)
  recalculateTrustProfile(data.customerId).catch(() => {});

  return result;
};

export const getAllOutstanding = async (query: GetOutstandingQuery) => {
  const {
    page = 1,
    limit = 10,
    searchCustomerName,
    searchCustomerCode,
    searchPhone,
    searchStoreName,
    customerId,
    storeId,
    status,
    sortBy = 'updatedAt',
    sortOrder = 'desc',
  } = query;

  const where: any = {
    status: status || { not: OutstandingStatus.DELETED },
  };

  if (customerId) where.customerId = customerId;
  if (storeId) where.storeId = storeId;

  if (searchCustomerName || searchCustomerCode || searchPhone) {
    where.customer = {
      ...(searchCustomerName && { name: { contains: searchCustomerName, mode: 'insensitive' } }),
      ...(searchCustomerCode && {
        customerCode: { contains: searchCustomerCode, mode: 'insensitive' },
      }),
      ...(searchPhone && { phone: { contains: searchPhone, mode: 'insensitive' } }),
    };
  }

  if (searchStoreName) {
    where.store = {
      name: { contains: searchStoreName, mode: 'insensitive' },
    };
  }

  const skip = (Number(page) - 1) * Number(limit);

  let orderByClause: any;
  if (sortBy === 'customerName') orderByClause = { customer: { name: sortOrder } };
  else if (sortBy === 'customerCode') orderByClause = { customer: { customerCode: sortOrder } };
  else if (sortBy === 'totalOutstanding') orderByClause = { totalOutstanding: sortOrder };
  else orderByClause = { updatedAt: sortOrder };

  const [total, ledgers] = await Promise.all([
    prisma.customerOutstanding.count({ where }),
    prisma.customerOutstanding.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy: orderByClause,
      include: {
        customer: { select: { id: true, name: true, customerCode: true, phone: true } },
        store: { select: { id: true, name: true, code: true } },
      },
    }),
  ]);

  return {
    total,
    page: Number(page),
    limit: Number(limit),
    totalPages: Math.ceil(total / Number(limit)),
    data: ledgers,
  };
};

export const getOutstandingById = async (id: string) => {
  const ledger = await prisma.customerOutstanding.findUnique({
    where: { id },
    include: {
      customer: true,
      store: true,
    },
  });

  if (!ledger || ledger.status === OutstandingStatus.DELETED) {
    throw new AppError('Outstanding ledger not found', 404);
  }

  return ledger;
};

export const updateOutstanding = async (id: string, data: UpdateOutstandingInput, user?: any) => {
  const ledger = await getOutstandingById(id);

  if (user?.role === 'STORE_MANAGER' && user.storeId) {
    if (ledger.storeId !== user.storeId) {
      throw new AppError('Forbidden: You can only edit outstanding amounts for your own store.', 403);
    }
  }

  const customer = ledger.customer;

  const finalTotalOutstanding =
    data.totalOutstanding !== undefined ? data.totalOutstanding : ledger.totalOutstanding;
  const finalTotalPaid = data.totalPaid !== undefined ? data.totalPaid : ledger.totalPaid;
  const finalLastPaymentAmount =
    data.lastPaymentAmount !== undefined ? data.lastPaymentAmount : ledger.lastPaymentAmount;

  if (finalLastPaymentAmount > finalTotalPaid) {
    throw new AppError('lastPaymentAmount cannot be greater than totalPaid', 400);
  }

  if (customer.creditLimit > 0 && finalTotalOutstanding > customer.creditLimit) {
    throw new AppError(
      `Total Outstanding cannot exceed Customer's credit limit of ${customer.creditLimit}`,
      400,
    );
  }

  const result = await prisma.customerOutstanding.update({
    where: { id },
    data: {
      ...data,
      lastPaymentDate: data.lastPaymentDate ? new Date(data.lastPaymentDate) : undefined,
    },
  });

  // Recalculate trust profile after updating outstanding (fire-and-forget)
  recalculateTrustProfile(ledger.customerId).catch(() => {});

  return result;
};

export const updateOutstandingStatus = async (id: string, status: OutstandingStatus) => {
  await getOutstandingById(id);
  return await prisma.customerOutstanding.update({ where: { id }, data: { status } });
};

export const softDeleteOutstanding = async (id: string) => {
  const ledger = await getOutstandingById(id);
  await prisma.customerOutstanding.update({
    where: { id },
    data: { status: OutstandingStatus.DELETED },
  });

  // Recalculate trust profile after deleting outstanding (fire-and-forget)
  recalculateTrustProfile(ledger.customerId).catch(() => {});
};

export const getCustomerOutstandingSummary = async (customerId: string) => {
  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new AppError('Customer not found', 404);

  const ledgers = await prisma.customerOutstanding.findMany({
    where: { customerId, status: { not: OutstandingStatus.DELETED } },
    include: {
      store: { select: { id: true, name: true, code: true } },
    },
  });

  const totalOutstandingAcrossStores = ledgers.reduce(
    (sum, ledger) => sum + ledger.totalOutstanding,
    0,
  );
  const totalPaidAcrossStores = ledgers.reduce((sum, ledger) => sum + ledger.totalPaid, 0);

  return {
    customer: {
      id: customer.id,
      name: customer.name,
      customerCode: customer.customerCode,
      phone: customer.phone,
      creditLimit: customer.creditLimit,
    },
    totalOutstandingAcrossStores,
    totalPaidAcrossStores,
    numberOfStoresWithOutstanding: ledgers.length,
    ledgers: ledgers.map((l) => ({
      storeId: l.store.id,
      storeName: l.store.name,
      storeCode: l.store.code,
      totalOutstanding: l.totalOutstanding,
      totalPaid: l.totalPaid,
      lastPaymentAmount: l.lastPaymentAmount,
      lastPaymentDate: l.lastPaymentDate,
      creditLimitUsed: l.creditLimitUsed,
      status: l.status,
    })),
  };
};
