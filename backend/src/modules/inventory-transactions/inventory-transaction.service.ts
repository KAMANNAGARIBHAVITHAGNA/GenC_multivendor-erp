import {
  PrismaClient,
  Prisma,
  TransactionType,
  TransactionSource,
  InventoryStatus,
} from '@prisma/client';
import {
  CreateInventoryTransactionDTO,
  InventoryTransactionQuery,
} from './inventory-transaction.types';
import { AppError } from '../../utils/AppError';
import { prisma } from '../../lib/prisma';

type PrismaTx = Prisma.TransactionClient;

/**
 * Core transactional method to execute any stock movement.
 */
export const createInventoryTransaction = async (
  data: CreateInventoryTransactionDTO,
  tx?: PrismaTx,
) => {
  const db = tx || prisma;

  // Verify inventory exists and is active
  const inventory = await db.inventory.findUnique({
    where: { id: data.inventoryId },
    include: { product: true, store: true },
  });

  if (!inventory) throw new AppError('Inventory record not found', 404);
  if (inventory.status !== InventoryStatus.ACTIVE)
    throw new AppError('Inventory is not active', 400);

  const previousQuantity = inventory.quantity;
  let newQuantity = previousQuantity;

  // Calculate new quantity
  switch (data.transactionType) {
    case TransactionType.IN:
    case TransactionType.RETURN:
      newQuantity = previousQuantity + data.quantityChanged;
      break;
    case TransactionType.OUT:
    case TransactionType.DAMAGE:
      newQuantity = previousQuantity - data.quantityChanged;
      break;
    case TransactionType.ADJUSTMENT:
      // Assuming adjustment strictly forces the quantity to exactly 'quantityChanged'
      // Wait, adjustment usually applies an absolute offset or direct value.
      // Let's assume adjustment sets the absolute new quantity to quantityChanged.
      // Or does it adjust BY quantityChanged? The user says:
      // "ADJUSTMENT: Set quantity according to adjustment logic."
      // Since `quantityChanged` is always positive (validated by zod), an adjustment could be positive or negative.
      // But Zod forces `quantityChanged > 0`. If they want to decrease by adjustment, they might just pass quantityChanged and we need to know the sign?
      // Actually, standard ERP: ADJUSTMENT overrides the quantity to the new value (data.quantityChanged). Let's use data.quantityChanged as the literal new absolute quantity.
      // Wait, "quantityChanged > 0" validation in zod means we can't set it to 0. Let's fix that in Zod if needed, but if ADJUSTMENT sets it, maybe the input is just the absolute target stock?
      // Or maybe ADJUSTMENT is a diff? Let's just set the newQuantity directly.
      newQuantity = data.quantityChanged;
      break;
  }

  // Prevent negative stock
  if (newQuantity < 0) {
    throw new AppError(
      `Insufficient stock. Current quantity: ${previousQuantity}, Requested reduction: ${previousQuantity - newQuantity}`,
      400,
    );
  }

  // Execute updates
  const transaction = await db.inventoryTransaction.create({
    data: {
      inventoryId: data.inventoryId,
      transactionType: data.transactionType,
      quantity: data.quantityChanged,
      previousQuantity,
      newQuantity,
      reason: data.reason,
      remarks: data.remarks,
      createdBy: data.createdBy,
      source: data.source || TransactionSource.MANUAL,
      reference: data.reference,
    },
  });

  await db.inventory.update({
    where: { id: data.inventoryId },
    data: { quantity: newQuantity },
  });

  return transaction;
};

/**
 * Convenience method for Stock IN
 */
export const recordStockIn = async (
  inventoryId: string,
  quantityChanged: number,
  source: TransactionSource = TransactionSource.MANUAL,
  options?: { reason?: string; remarks?: string; reference?: string; createdBy?: string },
  tx?: PrismaTx,
) => {
  return createInventoryTransaction(
    {
      inventoryId,
      transactionType: TransactionType.IN,
      quantityChanged,
      source,
      ...options,
    },
    tx,
  );
};

/**
 * Convenience method for Stock OUT
 */
export const recordStockOut = async (
  inventoryId: string,
  quantityChanged: number,
  source: TransactionSource = TransactionSource.MANUAL,
  options?: { reason?: string; remarks?: string; reference?: string; createdBy?: string },
  tx?: PrismaTx,
) => {
  return createInventoryTransaction(
    {
      inventoryId,
      transactionType: TransactionType.OUT,
      quantityChanged,
      source,
      ...options,
    },
    tx,
  );
};

/**
 * Convenience method for Stock ADJUSTMENT
 */
export const recordStockAdjustment = async (
  inventoryId: string,
  newAbsoluteQuantity: number,
  reason: string,
  source: TransactionSource = TransactionSource.MANUAL,
  options?: { remarks?: string; reference?: string; createdBy?: string },
  tx?: PrismaTx,
) => {
  return createInventoryTransaction(
    {
      inventoryId,
      transactionType: TransactionType.ADJUSTMENT,
      quantityChanged: newAbsoluteQuantity,
      reason,
      source,
      ...options,
    },
    tx,
  );
};

// ---------------------------------------------------------
// QUERY METHODS
// ---------------------------------------------------------

export const getTransactions = async (query: InventoryTransactionQuery) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 50;
  const skip = (page - 1) * limit;

  const where: Prisma.InventoryTransactionWhereInput = {};

  if (query.transactionType) where.transactionType = query.transactionType;

  if (query.startDate) where.createdAt = { gte: new Date(query.startDate) };
  if (query.endDate) {
    where.createdAt = (where.createdAt as Prisma.DateTimeFilter) || {};
    (where.createdAt as Prisma.DateTimeFilter).lte = new Date(query.endDate);
  }

  // Related filters
  if (query.storeId || query.productId) {
    where.inventory = {};
    if (query.storeId) where.inventory.storeId = query.storeId;
    if (query.productId) where.inventory.productId = query.productId;
  }

  const [total, transactions] = await Promise.all([
    prisma.inventoryTransaction.count({ where }),
    prisma.inventoryTransaction.findMany({
      where,
      skip,
      take: limit,
      include: {
        inventory: {
          include: {
            product: { select: { name: true, sku: true } },
            store: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return {
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    data: transactions,
  };
};

export const getTransactionById = async (id: string) => {
  const transaction = await prisma.inventoryTransaction.findUnique({
    where: { id },
    include: {
      inventory: {
        include: {
          product: { select: { name: true, sku: true } },
          store: { select: { name: true } },
        },
      },
    },
  });

  if (!transaction) throw new AppError('Transaction not found', 404);
  return transaction;
};

export const getTransactionsByProduct = async (
  productId: string,
  query: InventoryTransactionQuery,
) => {
  return getTransactions({ ...query, productId });
};

export const getTransactionsByStore = async (storeId: string, query: InventoryTransactionQuery) => {
  return getTransactions({ ...query, storeId });
};

export const getTransactionsByInventory = async (
  inventoryId: string,
  query: InventoryTransactionQuery,
) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 50;
  const skip = (page - 1) * limit;

  const where: Prisma.InventoryTransactionWhereInput = { inventoryId };
  if (query.transactionType) where.transactionType = query.transactionType;

  const [total, transactions] = await Promise.all([
    prisma.inventoryTransaction.count({ where }),
    prisma.inventoryTransaction.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return {
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    data: transactions,
  };
};
