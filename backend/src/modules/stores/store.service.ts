import {
  StoreStatus,
  VendorStatus,
  Prisma,
  RegistrationPaymentStatus,
} from '@prisma/client';
import { AppError } from '../../utils/AppError';
import { GetStoresQuery } from './store.types';
import { notificationService } from '../../services/notification/notification.service';
import { prisma } from '../../lib/prisma';
import { hashPassword } from '../../utils/password.util';
import { Role } from '@prisma/client';

export const createStore = async (data: any) => {
  const { vendorId, code, email, phone, managerPassword, ...storeData } = data;

  const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
  if (!vendor || vendor.status === VendorStatus.DELETED) {
    throw new AppError('Vendor not found', 404);
  }
  if (vendor.status !== VendorStatus.ACTIVE) {
    throw new AppError('Vendor is not ACTIVE', 403);
  }

  const existingCode = await prisma.store.findUnique({ where: { code } });
  if (existingCode) throw new AppError('Store code already exists', 409);

  const existingEmail = await prisma.store.findUnique({ where: { email } });
  if (existingEmail) throw new AppError('Email already exists', 409);

  const existingPhone = await prisma.store.findUnique({ where: { phone } });
  if (existingPhone) throw new AppError('Phone already exists', 409);

  const isPaid = storeData.registrationPaymentStatus === RegistrationPaymentStatus.PAID;

  const store = await prisma.store.create({
    data: {
      ...storeData,
      vendorId,
      code,
      email,
      phone,
      isSyncEnabled: isPaid,
      registrationPaymentDate: isPaid ? new Date() : null,
    },
  });

  // Provision Store Manager User Account
  const passwordToUse = managerPassword || 'Store@123';
  const passwordHash = await hashPassword(passwordToUse);

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    await prisma.user.update({
      where: { id: existingUser.id },
      data: {
        storeId: store.id,
        vendorId: store.vendorId,
        role: Role.STORE_MANAGER,
        passwordHash,
        isActive: isPaid,
      },
    });
  } else {
    await prisma.user.create({
      data: {
        email: store.email,
        passwordHash,
        role: Role.STORE_MANAGER,
        firstName: store.name,
        lastName: 'Manager',
        storeId: store.id,
        vendorId: store.vendorId,
        isActive: isPaid,
      },
    });
  }

  return store;
};

export const getAllStores = async (query: GetStoresQuery) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;

  const where: Prisma.StoreWhereInput = {
    status: { not: StoreStatus.DELETED },
  };

  if (query.vendorId) where.vendorId = query.vendorId;
  if (query.status) where.status = query.status;
  if (query.city) {
    where.city = { equals: query.city, mode: 'insensitive' };
  }

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { code: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
      { city: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const orderBy: Prisma.StoreOrderByWithRelationInput = {};
  if (query.sortBy) {
    orderBy[query.sortBy] = query.sortOrder === 'asc' ? 'asc' : 'desc';
  } else {
    orderBy.createdAt = 'desc';
  }

  const [stores, total] = await Promise.all([
    prisma.store.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        vendor: {
          select: { id: true, name: true, email: true },
        },
        users: {
          where: { role: Role.STORE_MANAGER },
          select: { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true },
        },
      },
    }),
    prisma.store.count({ where }),
  ]);

  return {
    stores,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getStoreById = async (id: string) => {
  const store = await prisma.store.findUnique({
    where: { id },
    include: {
      vendor: true,
      users: {
        where: { role: Role.STORE_MANAGER },
        select: { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true },
      },
    },
  });

  if (!store || store.status === StoreStatus.DELETED) {
    throw new AppError('Store not found', 404);
  }

  return store;
};

export const updateStore = async (id: string, data: any) => {
  const store = await prisma.store.findUnique({ where: { id } });
  if (!store || store.status === StoreStatus.DELETED) {
    throw new AppError('Store not found', 404);
  }

  const { managerPassword, ...restData } = data;

  if (restData.vendorId && restData.vendorId !== store.vendorId) {
    const vendor = await prisma.vendor.findUnique({ where: { id: restData.vendorId } });
    if (!vendor || vendor.status === VendorStatus.DELETED) {
      throw new AppError('Vendor not found', 404);
    }
    if (vendor.status !== VendorStatus.ACTIVE) {
      throw new AppError('Vendor is not ACTIVE', 403);
    }
  }

  if (restData.code && restData.code !== store.code) {
    const existing = await prisma.store.findUnique({ where: { code: restData.code } });
    if (existing) throw new AppError('Store code already exists', 409);
  }
  if (restData.email && restData.email !== store.email) {
    const existing = await prisma.store.findUnique({ where: { email: restData.email } });
    if (existing) throw new AppError('Email already exists', 409);
  }
  if (restData.phone && restData.phone !== store.phone) {
    const existing = await prisma.store.findUnique({ where: { phone: restData.phone } });
    if (existing) throw new AppError('Phone already exists', 409);
  }

  const updateData = { ...restData };
  if (restData.registrationPaymentStatus) {
    updateData.isSyncEnabled = restData.registrationPaymentStatus === 'PAID';
    if (restData.registrationPaymentStatus === 'PAID') {
      updateData.registrationPaymentDate = new Date();
    }
  }

  const updatedStore = await prisma.store.update({
    where: { id },
    data: updateData,
  });

  // Update manager password or email if provided
  if (managerPassword || restData.email) {
    const manager = await prisma.user.findFirst({
      where: { storeId: id, role: Role.STORE_MANAGER },
    });
    if (manager) {
      const userUpdate: any = {};
      if (managerPassword) userUpdate.passwordHash = await hashPassword(managerPassword);
      if (restData.email) userUpdate.email = restData.email;
      await prisma.user.update({
        where: { id: manager.id },
        data: userUpdate,
      });
    } else if (managerPassword) {
      // Create new manager user
      await prisma.user.create({
        data: {
          email: updatedStore.email,
          passwordHash: await hashPassword(managerPassword),
          role: Role.STORE_MANAGER,
          firstName: updatedStore.name,
          lastName: 'Manager',
          storeId: updatedStore.id,
          vendorId: updatedStore.vendorId,
          isActive: updatedStore.registrationPaymentStatus === 'PAID',
        },
      });
    }
  }

  return updatedStore;
};

export const updateStoreStatus = async (id: string, status: StoreStatus) => {
  const store = await prisma.store.findUnique({ where: { id } });
  if (!store || store.status === StoreStatus.DELETED) {
    throw new AppError('Store not found', 404);
  }

  const updatedStore = await prisma.store.update({
    where: { id },
    data: { status },
  });

  // Sync user active state with store status
  await prisma.user.updateMany({
    where: { storeId: id, role: Role.STORE_MANAGER },
    data: { isActive: status === StoreStatus.ACTIVE && store.registrationPaymentStatus === RegistrationPaymentStatus.PAID },
  });

  return updatedStore;
};

export const softDeleteStore = async (id: string) => {
  const store = await prisma.store.findUnique({ where: { id } });
  if (!store || store.status === StoreStatus.DELETED) {
    throw new AppError('Store not found', 404);
  }

  const timestamp = Date.now();
  await prisma.store.update({
    where: { id },
    data: { 
      status: StoreStatus.DELETED,
      code: `${store.code}_deleted_${timestamp}`,
      email: `${store.email}_deleted_${timestamp}`,
      phone: `${store.phone}_deleted_${timestamp}`
    },
  });

  await prisma.user.updateMany({
    where: { storeId: id },
    data: { isActive: false },
  });
};

export const updateStoreRegistrationPayment = async (
  id: string,
  status: RegistrationPaymentStatus,
) => {
  const store = await prisma.store.findUnique({ where: { id } });
  if (!store || store.status === StoreStatus.DELETED) {
    throw new AppError('Store not found', 404);
  }

  const isPaid = status === RegistrationPaymentStatus.PAID;
  const updatedStore = await prisma.store.update({
    where: { id },
    data: {
      registrationPaymentStatus: status,
      isSyncEnabled: isPaid,
      registrationPaymentDate: isPaid ? new Date() : null,
    },
  });

  // Activate or deactivate store manager users depending on payment status
  await prisma.user.updateMany({
    where: { storeId: id, role: Role.STORE_MANAGER },
    data: { isActive: isPaid && store.status === StoreStatus.ACTIVE },
  });

  if (store.registrationPaymentStatus === RegistrationPaymentStatus.PENDING && isPaid) {
    notificationService.emit('RegistrationPaymentApproved', {
      storeId: id,
      storeName: updatedStore.name,
      registrationPaymentStatus: updatedStore.registrationPaymentStatus,
      registrationPaymentDate:
        updatedStore.registrationPaymentDate?.toISOString() || new Date().toISOString(),
      isSyncEnabled: updatedStore.isSyncEnabled,
    });
  }

  return updatedStore;
};

export const resetStoreManagerPassword = async (storeId: string, password: string) => {
  const store = await prisma.store.findUnique({ where: { id: storeId } });
  if (!store || store.status === StoreStatus.DELETED) {
    throw new AppError('Store not found', 404);
  }

  const passwordHash = await hashPassword(password);
  const manager = await prisma.user.findFirst({
    where: { storeId, role: Role.STORE_MANAGER },
  });

  if (manager) {
    await prisma.user.update({
      where: { id: manager.id },
      data: { passwordHash },
    });
    return { success: true, email: manager.email, message: 'Password reset successfully' };
  } else {
    const newUser = await prisma.user.create({
      data: {
        email: store.email,
        passwordHash,
        role: Role.STORE_MANAGER,
        firstName: store.name,
        lastName: 'Manager',
        storeId: store.id,
        vendorId: store.vendorId,
        isActive: store.registrationPaymentStatus === RegistrationPaymentStatus.PAID,
      },
    });
    return { success: true, email: newUser.email, message: 'Store manager created and password set' };
  }
};
