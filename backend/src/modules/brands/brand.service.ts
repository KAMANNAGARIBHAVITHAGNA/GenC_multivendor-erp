import { BrandStatus, Prisma, ProductStatus } from '@prisma/client';
import { AppError } from '../../utils/AppError';
import { GetBrandsQuery } from './brand.types';
import { prisma } from '../../lib/prisma';

export const createBrand = async (data: any) => {
  return prisma.brand.create({ data });
};

export const getAllBrands = async (query: GetBrandsQuery) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;

  const where: Prisma.BrandWhereInput = {
    status: { not: BrandStatus.DELETED },
  };

  if (query.status) where.status = query.status;
  if (query.search) {
    where.name = { contains: query.search, mode: 'insensitive' };
  }

  const orderBy: Prisma.BrandOrderByWithRelationInput = {};
  if (query.sortBy) {
    orderBy[query.sortBy] = query.sortOrder === 'asc' ? 'asc' : 'desc';
  } else {
    orderBy.createdAt = 'desc';
  }

  const [brands, total] = await Promise.all([
    prisma.brand.findMany({ where, skip, take: limit, orderBy }),
    prisma.brand.count({ where }),
  ]);

  return { brands, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

export const getBrandById = async (id: string) => {
  const brand = await prisma.brand.findUnique({ where: { id } });
  if (!brand || brand.status === BrandStatus.DELETED) {
    throw new AppError('Brand Not Found', 404);
  }
  return brand;
};

export const updateBrand = async (id: string, data: any) => {
  await getBrandById(id);
  return prisma.brand.update({ where: { id }, data });
};

export const updateBrandStatus = async (id: string, status: BrandStatus) => {
  await getBrandById(id);
  return prisma.brand.update({ where: { id }, data: { status } });
};

export const softDeleteBrand = async (id: string) => {
  const brand = await prisma.brand.findUnique({
    where: { id },
    include: { products: { where: { status: { not: ProductStatus.DELETED } }, take: 1 } },
  });
  if (!brand || brand.status === BrandStatus.DELETED) throw new AppError('Brand Not Found', 404);

  if (brand.products.length > 0) {
    throw new AppError('Cannot delete Brand because it is referenced by active products', 409);
  }

  await prisma.brand.update({ where: { id }, data: { status: BrandStatus.DELETED } });
};
