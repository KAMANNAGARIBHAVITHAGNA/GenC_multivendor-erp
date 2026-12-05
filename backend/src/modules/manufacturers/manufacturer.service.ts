import { ManufacturerStatus, Prisma, ProductStatus } from '@prisma/client';
import { AppError } from '../../utils/AppError';
import { GetManufacturersQuery } from './manufacturer.types';
import { prisma } from '../../lib/prisma';

export const createManufacturer = async (data: any) => {
  return prisma.manufacturer.create({ data });
};

export const getAllManufacturers = async (query: GetManufacturersQuery) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;

  const where: Prisma.ManufacturerWhereInput = {
    status: { not: ManufacturerStatus.DELETED },
  };

  if (query.status) where.status = query.status;
  if (query.search) {
    where.name = { contains: query.search, mode: 'insensitive' };
  }

  const orderBy: Prisma.ManufacturerOrderByWithRelationInput = {};
  if (query.sortBy) {
    orderBy[query.sortBy] = query.sortOrder === 'asc' ? 'asc' : 'desc';
  } else {
    orderBy.createdAt = 'desc';
  }

  const [manufacturers, total] = await Promise.all([
    prisma.manufacturer.findMany({ where, skip, take: limit, orderBy }),
    prisma.manufacturer.count({ where }),
  ]);

  return { manufacturers, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

export const getManufacturerById = async (id: string) => {
  const manufacturer = await prisma.manufacturer.findUnique({ where: { id } });
  if (!manufacturer || manufacturer.status === ManufacturerStatus.DELETED) {
    throw new AppError('Manufacturer Not Found', 404);
  }
  return manufacturer;
};

export const updateManufacturer = async (id: string, data: any) => {
  await getManufacturerById(id);
  return prisma.manufacturer.update({ where: { id }, data });
};

export const updateManufacturerStatus = async (id: string, status: ManufacturerStatus) => {
  await getManufacturerById(id);
  return prisma.manufacturer.update({ where: { id }, data: { status } });
};

export const softDeleteManufacturer = async (id: string) => {
  const manufacturer = await prisma.manufacturer.findUnique({
    where: { id },
    include: { products: { where: { status: { not: ProductStatus.DELETED } }, take: 1 } },
  });
  if (!manufacturer || manufacturer.status === ManufacturerStatus.DELETED) {
    throw new AppError('Manufacturer Not Found', 404);
  }

  if (manufacturer.products.length > 0) {
    throw new AppError(
      'Cannot delete Manufacturer because it is referenced by active products',
      409,
    );
  }

  await prisma.manufacturer.update({ where: { id }, data: { status: ManufacturerStatus.DELETED } });
};
