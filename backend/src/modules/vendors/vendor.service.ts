import { VendorStatus, Prisma } from '@prisma/client';
import { AppError } from '../../utils/AppError';
import { GetVendorsQuery } from './vendor.types';
import { prisma } from '../../lib/prisma';

export const createVendor = async (data: any) => {
  const { email, phone, gstNumber } = data;

  const existingEmail = await prisma.vendor.findUnique({ where: { email } });
  if (existingEmail) throw new AppError('Email already exists', 409);

  const existingPhone = await prisma.vendor.findUnique({ where: { phone } });
  if (existingPhone) throw new AppError('Phone already exists', 409);

  if (gstNumber) {
    const existingGst = await prisma.vendor.findUnique({ where: { gstNumber } });
    if (existingGst) throw new AppError('GST already exists', 409);
  }

  const vendor = await prisma.vendor.create({
    data: {
      ...data,
      gstNumber: gstNumber || null,
    },
  });

  return vendor;
};

export const getAllVendors = async (query: GetVendorsQuery) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;

  const where: Prisma.VendorWhereInput = {
    status: { not: VendorStatus.DELETED }, // Do not show deleted vendors
  };

  if (query.status) {
    where.status = query.status;
  }

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
      { phone: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const orderBy: Prisma.VendorOrderByWithRelationInput = {};
  if (query.sortBy) {
    orderBy[query.sortBy] = query.sortOrder === 'asc' ? 'asc' : 'desc';
  } else {
    orderBy.createdAt = 'desc';
  }

  const [vendors, total] = await Promise.all([
    prisma.vendor.findMany({
      where,
      skip,
      take: limit,
      orderBy,
    }),
    prisma.vendor.count({ where }),
  ]);

  return {
    vendors,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getVendorById = async (id: string) => {
  const vendor = await prisma.vendor.findUnique({
    where: { id },
    include: {
      _count: {
        select: { stores: true },
      },
    },
  });

  if (!vendor || vendor.status === VendorStatus.DELETED) {
    throw new AppError('Vendor not found', 404);
  }

  return vendor;
};

export const updateVendor = async (id: string, data: any) => {
  const vendor = await prisma.vendor.findUnique({ where: { id } });
  if (!vendor || vendor.status === VendorStatus.DELETED) {
    throw new AppError('Vendor not found', 404);
  }

  if (data.email && data.email !== vendor.email) {
    const existing = await prisma.vendor.findUnique({ where: { email: data.email } });
    if (existing) throw new AppError('Email already exists', 409);
  }

  if (data.phone && data.phone !== vendor.phone) {
    const existing = await prisma.vendor.findUnique({ where: { phone: data.phone } });
    if (existing) throw new AppError('Phone already exists', 409);
  }

  if (data.gstNumber && data.gstNumber !== vendor.gstNumber) {
    const existing = await prisma.vendor.findUnique({ where: { gstNumber: data.gstNumber } });
    if (existing) throw new AppError('GST already exists', 409);
  }

  const updatedVendor = await prisma.vendor.update({
    where: { id },
    data: {
      ...data,
      gstNumber: data.gstNumber || null,
    },
  });

  return updatedVendor;
};

export const updateVendorStatus = async (id: string, status: VendorStatus) => {
  const vendor = await prisma.vendor.findUnique({ where: { id } });
  if (!vendor || vendor.status === VendorStatus.DELETED) {
    throw new AppError('Vendor not found', 404);
  }

  const updatedVendor = await prisma.vendor.update({
    where: { id },
    data: { status },
  });

  return updatedVendor;
};

export const softDeleteVendor = async (id: string) => {
  const vendor = await prisma.vendor.findUnique({ where: { id } });
  if (!vendor || vendor.status === VendorStatus.DELETED) {
    throw new AppError('Vendor not found', 404);
  }

  await prisma.vendor.update({
    where: { id },
    data: { status: VendorStatus.DELETED },
  });
};
