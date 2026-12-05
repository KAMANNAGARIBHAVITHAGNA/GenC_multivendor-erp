import { PricingStatus, StoreStatus, ProductStatus } from '@prisma/client';
import { AppError } from '../../utils/AppError';
import { CreatePricingInput, UpdatePricingInput, GetPricingQuery } from './pricing.types';
import { prisma } from '../../lib/prisma';

export const createPricing = async (data: CreatePricingInput, user?: any) => {
  if (user?.role === 'STORE_MANAGER' && user.storeId) {
    if (data.storeId && data.storeId !== user.storeId) {
      throw new AppError('Forbidden: You can only create pricing for your own store', 403);
    }
    data.storeId = user.storeId;
  }

  const store = await prisma.store.findUnique({ where: { id: data.storeId } });
  if (!store) {
    throw new AppError('Store not found', 404);
  }
  if (store.status !== StoreStatus.ACTIVE) {
    throw new AppError('Cannot add pricing for an inactive store', 400);
  }

  const product = await prisma.product.findUnique({ where: { id: data.productId } });
  if (!product) {
    throw new AppError('Product not found', 404);
  }
  if (product.status !== ProductStatus.ACTIVE) {
    throw new AppError('Cannot add pricing for an inactive product', 400);
  }

  const existingPricing = await prisma.pricing.findUnique({
    where: {
      storeId_productId: {
        storeId: data.storeId,
        productId: data.productId,
      },
    },
  });

  if (existingPricing) {
    throw new AppError('Pricing record already exists for this store and product', 409);
  }

  return await prisma.pricing.create({ data });
};

export const getAllPricing = async (query: GetPricingQuery, user?: any) => {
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
    status: status || { not: PricingStatus.DELETED },
  };

  // If Store Manager, strictly lock to their store
  if (user?.role === 'STORE_MANAGER' && user.storeId) {
    where.storeId = user.storeId;
  } else if (storeId) {
    where.storeId = storeId;
  }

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

  const [total, pricingRecords] = await Promise.all([
    prisma.pricing.count({ where }),
    prisma.pricing.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy,
      include: {
        store: { select: { id: true, name: true, code: true } },
        product: { select: { id: true, name: true, sku: true } },
      },
    }),
  ]);

  return {
    total,
    page: Number(page),
    limit: Number(limit),
    totalPages: Math.ceil(total / Number(limit)),
    data: pricingRecords,
  };
};

export const getPricingById = async (id: string) => {
  const pricing = await prisma.pricing.findUnique({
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

  if (!pricing || pricing.status === PricingStatus.DELETED) {
    throw new AppError('Pricing not found', 404);
  }

  return pricing;
};

export const updatePricing = async (id: string, data: UpdatePricingInput, user?: any) => {
  const existingPricing = await getPricingById(id);

  if (user?.role === 'STORE_MANAGER' && user.storeId) {
    if (existingPricing.storeId !== user.storeId) {
      throw new AppError('Forbidden: You can only edit pricing for your own store', 403);
    }
  }

  const finalMrp = data.mrp !== undefined ? data.mrp : existingPricing.mrp;
  const finalSellingPrice =
    data.sellingPrice !== undefined ? data.sellingPrice : existingPricing.sellingPrice;

  if (finalSellingPrice > finalMrp) {
    throw new AppError('Selling price cannot be greater than MRP', 400);
  }

  return await prisma.pricing.update({ where: { id }, data });
};

export const updatePricingStatus = async (id: string, status: PricingStatus) => {
  await getPricingById(id);
  return await prisma.pricing.update({ where: { id }, data: { status } });
};

export const softDeletePricing = async (id: string, user?: any) => {
  const existingPricing = await getPricingById(id);
  if (user?.role === 'STORE_MANAGER' && user.storeId) {
    if (existingPricing.storeId !== user.storeId) {
      throw new AppError('Forbidden: You can only delete pricing for your own store', 403);
    }
  }
  await prisma.pricing.update({ where: { id }, data: { status: PricingStatus.DELETED } });
};

export const comparePricing = async (productId: string) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      category: { select: { id: true, name: true } },
      brand: { select: { id: true, name: true } },
    },
  });

  if (!product) {
    throw new AppError('Product not found', 404);
  }

  const pricingRecords = await prisma.pricing.findMany({
    where: {
      productId,
      status: PricingStatus.ACTIVE,
    },
    include: {
      store: { select: { id: true, name: true, code: true } },
    },
    orderBy: {
      sellingPrice: 'asc',
    },
  });

  if (pricingRecords.length === 0) {
    return {
      product,
      pricingData: [],
      priceMismatch: false,
      lowestPrice: 0,
      highestPrice: 0,
      priceDifference: 0,
    };
  }

  const sellingPrices = pricingRecords.map((p) => p.sellingPrice);
  const lowestPrice = Math.min(...sellingPrices);
  const highestPrice = Math.max(...sellingPrices);
  const priceDifference = highestPrice - lowestPrice;
  const priceMismatch = priceDifference > 0;

  return {
    product,
    pricingData: pricingRecords,
    priceMismatch,
    lowestPrice,
    highestPrice,
    priceDifference,
  };
};
