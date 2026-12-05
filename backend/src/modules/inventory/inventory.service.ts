import { InventoryStatus, StoreStatus, ProductStatus } from '@prisma/client';
import { AppError } from '../../utils/AppError';
import { CreateInventoryInput, UpdateInventoryInput, GetInventoryQuery } from './inventory.types';
import { prisma } from '../../lib/prisma';

const mapInventoryWithLowStock = (inventory: any) => {
  return {
    ...inventory,
    isLowStock: inventory.quantity <= inventory.minimumStock,
  };
};

export const createInventory = async (data: CreateInventoryInput) => {
  const store = await prisma.store.findUnique({ where: { id: data.storeId } });
  if (!store) {
    throw new AppError('Store not found', 404);
  }
  if (store.status !== StoreStatus.ACTIVE) {
    throw new AppError('Cannot add inventory to an inactive store', 400);
  }

  const product = await prisma.product.findUnique({ where: { id: data.productId } });
  if (!product) {
    throw new AppError('Product not found', 404);
  }
  if (product.status !== ProductStatus.ACTIVE) {
    throw new AppError('Cannot add inventory for an inactive product', 400);
  }

  const existingInventory = await prisma.inventory.findUnique({
    where: {
      storeId_productId: {
        storeId: data.storeId,
        productId: data.productId,
      },
    },
  });

  if (existingInventory) {
    throw new AppError('Inventory record already exists for this store and product', 409);
  }

  const inventory = await prisma.inventory.create({ data });
  return mapInventoryWithLowStock(inventory);
};

export const getAllInventory = async (query: GetInventoryQuery) => {
  const {
    page = 1,
    limit = 10,
    search,
    sku,
    storeId,
    categoryId,
    brandId,
    status,
    sortBy = 'updatedAt',
    sortOrder = 'desc',
  } = query;

  const where: any = {
    status: status || { not: InventoryStatus.DELETED },
  };

  if (storeId) where.storeId = storeId;

  const productFilter: any = {};
  if (search) {
    productFilter.name = { contains: search, mode: 'insensitive' };
  }
  if (sku) {
    productFilter.sku = { contains: sku, mode: 'insensitive' };
  }
  if (categoryId) {
    productFilter.categoryId = categoryId;
  }
  if (brandId) {
    productFilter.brandId = brandId;
  }

  if (Object.keys(productFilter).length > 0) {
    where.product = productFilter;
  }

  const orderBy: any = {};
  if (sortBy === 'productName') {
    orderBy.product = { name: sortOrder };
  } else {
    orderBy[sortBy as string] = sortOrder;
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [total, inventoryRecords] = await Promise.all([
    prisma.inventory.count({ where }),
    prisma.inventory.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy,
      include: {
        store: { select: { id: true, name: true, code: true } },
        product: { select: { id: true, name: true, sku: true, eanCode: true } },
      },
    }),
  ]);

  return {
    total,
    page: Number(page),
    limit: Number(limit),
    totalPages: Math.ceil(total / Number(limit)),
    data: inventoryRecords.map(mapInventoryWithLowStock),
  };
};

export const getInventoryById = async (id: string) => {
  const inventory = await prisma.inventory.findUnique({
    where: { id },
    include: {
      store: { select: { id: true, name: true, code: true, email: true, phone: true } },
      product: {
        include: {
          category: { select: { id: true, name: true } },
          brand: { select: { id: true, name: true } },
          manufacturer: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!inventory || inventory.status === InventoryStatus.DELETED) {
    throw new AppError('Inventory not found', 404);
  }

  return mapInventoryWithLowStock(inventory);
};

export const updateInventory = async (id: string, data: UpdateInventoryInput) => {
  await getInventoryById(id);
  const inventory = await prisma.inventory.update({ where: { id }, data });
  return mapInventoryWithLowStock(inventory);
};

export const updateInventoryStatus = async (id: string, status: InventoryStatus) => {
  await getInventoryById(id);
  const inventory = await prisma.inventory.update({ where: { id }, data: { status } });
  return mapInventoryWithLowStock(inventory);
};

export const softDeleteInventory = async (id: string) => {
  await getInventoryById(id);
  await prisma.inventory.update({ where: { id }, data: { status: InventoryStatus.DELETED } });
};

export const getLowStockInventory = async () => {
  const inventoryRecords = await prisma.inventory.findMany({
    where: {
      status: InventoryStatus.ACTIVE,
    },
    include: {
      store: { select: { id: true, name: true } },
      product: { select: { id: true, name: true, sku: true } },
    },
  });

  const lowStockRecords = inventoryRecords
    .map(mapInventoryWithLowStock)
    .filter((inv: any) => inv.isLowStock);

  return lowStockRecords;
};
