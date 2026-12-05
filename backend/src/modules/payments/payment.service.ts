import {
  TransactionStatus,
  OrderStatus,
  PaymentStatus,
  CustomerStatus,
  StoreStatus,
} from '@prisma/client';
import { AppError } from '../../utils/AppError';
import { CreatePaymentInput, GetPaymentsQuery } from './payment.types';
import { prisma } from '../../lib/prisma';
import { recalculateTrustProfile } from '../buyer-trust/buyer-trust.service';

const generatePaymentNumber = async (): Promise<string> => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const latestPayment = await prisma.payment.findFirst({
    where: { paymentNumber: { startsWith: `PAY-${dateStr}` } },
    orderBy: { createdAt: 'desc' },
  });

  let seq = 1;
  if (latestPayment) {
    const parts = latestPayment.paymentNumber.split('-');
    seq = parseInt(parts[2], 10) + 1;
  }
  return `PAY-${dateStr}-${seq.toString().padStart(6, '0')}`;
};

export const createPayment = async (data: CreatePaymentInput, userId?: string) => {
  const result = await prisma.$transaction(async (tx) => {
    // 1. Validate Customer
    const customer = await tx.customer.findUnique({ where: { id: data.customerId } });
    if (!customer) throw new AppError('Customer not found', 404);
    if (customer.status !== CustomerStatus.ACTIVE)
      throw new AppError('Customer is not active', 400);

    // 2. Validate Store
    const store = await tx.store.findUnique({ where: { id: data.storeId } });
    if (!store) throw new AppError('Store not found', 404);
    if (store.status !== StoreStatus.ACTIVE) throw new AppError('Store is not active', 400);

    // 3. Validate Outstanding Ledger
    let outstanding = data.customerOutstandingId
      ? await tx.customerOutstanding.findUnique({ where: { id: data.customerOutstandingId } })
      : await tx.customerOutstanding.findFirst({
          where: { customerId: data.customerId, storeId: data.storeId },
        });

    if (!outstanding) {
      outstanding = await tx.customerOutstanding.create({
        data: {
          customerId: data.customerId,
          storeId: data.storeId,
          totalOutstanding: 0,
          totalPaid: 0,
          creditLimitUsed: 0,
        },
      });
    }

    if (outstanding.customerId !== data.customerId || outstanding.storeId !== data.storeId) {
      throw new AppError('Outstanding ledger mismatch with Customer/Store', 400);
    }

    if (data.amount > outstanding.totalOutstanding) {
      throw new AppError(
        `Payment amount (${data.amount}) exceeds total outstanding (${outstanding.totalOutstanding})`,
        400,
      );
    }

    // 4. Create Payment
    const paymentNumber = await generatePaymentNumber();
    const payment = await tx.payment.create({
      data: {
        paymentNumber,
        customerId: data.customerId,
        storeId: data.storeId,
        customerOutstandingId: outstanding.id,
        orderId: data.orderId,
        amount: data.amount,
        paymentMethod: data.paymentMethod,
        referenceNumber: data.referenceNumber,
        remarks: data.remarks,
        receivedBy: userId,
        status: TransactionStatus.SUCCESS,
      },
    });

    const newOutstandingBalance = outstanding.totalOutstanding - data.amount;
    const newCreditLimitUsed = Math.max(0, outstanding.creditLimitUsed - data.amount);

    // 5, 6, 7. Update Outstanding Ledger
    await tx.customerOutstanding.update({
      where: { id: outstanding.id },
      data: {
        totalOutstanding: { decrement: data.amount },
        totalPaid: { increment: data.amount },
        lastPaymentAmount: data.amount,
        lastPaymentDate: new Date(),
        creditLimitUsed: newCreditLimitUsed, // Credit limit frees up upon payment (floored at 0)
      },
    });

    // 8. Update related Order payment status
    // Fetch all UNPAID or PARTIALLY_PAID CREDIT orders for this customer and store
    const ordersToUpdate = await tx.order.findMany({
      where: {
        customerId: data.customerId,
        storeId: data.storeId,
        paymentStatus: { in: [PaymentStatus.UNPAID, PaymentStatus.PARTIALLY_PAID] },
        orderStatus: { notIn: [OrderStatus.CANCELLED] },
      },
    });

    if (ordersToUpdate.length > 0) {
      const newStatus =
        newOutstandingBalance <= 0.001 ? PaymentStatus.PAID : PaymentStatus.PARTIALLY_PAID;

      await tx.order.updateMany({
        where: { id: { in: ordersToUpdate.map((o) => o.id) } },
        data: { paymentStatus: newStatus },
      });
    }

    return payment;
  });

  // Recalculate buyer trust profile after payment (fire-and-forget)
  recalculateTrustProfile(data.customerId).catch(() => {
    // Silently ignore — trust recalculation is best-effort
  });

  return result;
};

export const getAllPayments = async (query: GetPaymentsQuery) => {
  const {
    page = 1,
    limit = 10,
    searchPaymentNumber,
    searchCustomerName,
    searchStoreName,
    customerId,
    storeId,
    paymentMethod,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = query;

  const where: any = {};

  if (searchPaymentNumber)
    where.paymentNumber = { contains: searchPaymentNumber, mode: 'insensitive' };
  if (customerId) where.customerId = customerId;
  if (storeId) where.storeId = storeId;
  if (paymentMethod) where.paymentMethod = paymentMethod;

  if (searchCustomerName) {
    where.customer = { name: { contains: searchCustomerName, mode: 'insensitive' } };
  }
  if (searchStoreName) {
    where.store = { name: { contains: searchStoreName, mode: 'insensitive' } };
  }

  // Adjust sortBy for 'paymentDate' mapping to 'createdAt'
  const actualSortBy = sortBy === 'paymentDate' ? 'createdAt' : sortBy;
  const skip = (Number(page) - 1) * Number(limit);

  const [total, payments] = await Promise.all([
    prisma.payment.count({ where }),
    prisma.payment.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy: { [actualSortBy]: sortOrder },
      include: {
        customer: { select: { id: true, name: true, customerCode: true } },
        store: { select: { id: true, name: true, code: true } },
      },
    }),
  ]);

  return {
    total,
    page: Number(page),
    limit: Number(limit),
    totalPages: Math.ceil(total / Number(limit)),
    data: payments,
  };
};

export const getPaymentById = async (id: string) => {
  const payment = await prisma.payment.findUnique({
    where: { id },
    include: {
      customer: true,
      store: true,
      customerOutstanding: true,
      order: true,
    },
  });

  if (!payment) throw new AppError('Payment not found', 404);
  return payment;
};

export const getPaymentsByCustomer = async (
  customerId: string,
  query: Omit<GetPaymentsQuery, 'customerId'>,
) => {
  return getAllPayments({ ...query, customerId });
};

export const getPaymentsByStore = async (
  storeId: string,
  query: Omit<GetPaymentsQuery, 'storeId'>,
) => {
  return getAllPayments({ ...query, storeId });
};

export const getPaymentsByOrder = async (
  orderId: string,
  query: Omit<GetPaymentsQuery, 'orderId'>,
) => {
  // To keep pagination standard, we query directly
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 10);
  const skip = (page - 1) * limit;

  const [total, payments] = await Promise.all([
    prisma.payment.count({ where: { orderId } }),
    prisma.payment.findMany({
      where: { orderId },
      skip,
      take: limit,
      orderBy: { createdAt: query.sortOrder || 'desc' },
      include: {
        customer: { select: { id: true, name: true, customerCode: true } },
        store: { select: { id: true, name: true, code: true } },
      },
    }),
  ]);

  return {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    data: payments,
  };
};
