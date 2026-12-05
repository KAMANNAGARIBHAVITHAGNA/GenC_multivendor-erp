import { verifyPassword } from '../../utils/password.util';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from '../../utils/jwt.util';
import { hashToken } from '../../utils/hash.util';
import { AppError } from '../../utils/AppError';

import { prisma } from '../../lib/prisma';

export const login = async (email: string, password: string) => {
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      customer: { select: { id: true } },
      store: {
        select: {
          id: true,
          name: true,
          code: true,
          status: true,
          registrationPaymentStatus: true,
        },
      },
    },
  });
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!user.isActive) {
    throw new AppError('User is deactivated', 403);
  }

  // Validate Store Manager access requirements
  if (user.role === 'STORE_MANAGER') {
    if (!user.store) {
      throw new AppError('No store assigned to this account. Please contact administrator.', 403);
    }
    if (user.store.registrationPaymentStatus !== 'PAID') {
      throw new AppError(
        'Store access is pending payment approval. Please contact administrator to activate paid store access.',
        403,
      );
    }
    if (user.store.status !== 'ACTIVE') {
      throw new AppError('Store account is currently inactive. Please contact administrator.', 403);
    }
  }

  const isPasswordValid = await verifyPassword(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  // Resolve the user's scope context
  const customerId = user.customer?.id ?? null;

  const payload = {
    id: user.id,
    role: user.role,
    vendorId: user.vendorId ?? null,
    storeId: user.storeId ?? null,
    customerId,
  };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  const hashedRefreshToken = hashToken(refreshToken);

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      token: hashedRefreshToken,
      expiresAt,
    },
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
      vendorId: user.vendorId ?? null,
      storeId: user.storeId ?? null,
      storeName: user.store?.name ?? null,
      storeCode: user.store?.code ?? null,
      customerId,
    },
  };
};

export const refresh = async (token: string) => {
  try {
    const payload = verifyRefreshToken(token);
    const hashedToken = hashToken(token);

    // Delete expired tokens for this user first
    await prisma.refreshToken.deleteMany({
      where: {
        userId: payload.id,
        expiresAt: { lt: new Date() },
      },
    });

    const existingToken = await prisma.refreshToken.findUnique({
      where: { token: hashedToken },
    });

    if (!existingToken || existingToken.isRevoked) {
      throw new AppError('Invalid or revoked refresh token', 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.id },
      include: {
        customer: { select: { id: true } },
        store: { select: { registrationPaymentStatus: true, status: true } },
      },
    });
    if (!user || !user.isActive) {
      throw new AppError('User account is invalid or inactive', 401);
    }
    if (user.role === 'STORE_MANAGER' && user.store?.registrationPaymentStatus !== 'PAID') {
      throw new AppError('Store access is pending payment approval. Please contact administrator.', 403);
    }

    // Rotate the token with full scope context preserved
    const newPayload = {
      id: user.id,
      role: user.role,
      vendorId: user.vendorId ?? null,
      storeId: user.storeId ?? null,
      customerId: user.customer?.id ?? null,
    };
    const newAccessToken = generateAccessToken(newPayload);
    const newRefreshToken = generateRefreshToken(newPayload);
    const newHashedRefreshToken = hashToken(newRefreshToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Update in DB (rotate)
    await prisma.refreshToken.update({
      where: { id: existingToken.id },
      data: { token: newHashedRefreshToken, expiresAt },
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Invalid or expired refresh token', 401);
  }
};

export const logout = async (token: string) => {
  const hashedToken = hashToken(token);
  await prisma.refreshToken.deleteMany({
    where: { token: hashedToken },
  });
};
