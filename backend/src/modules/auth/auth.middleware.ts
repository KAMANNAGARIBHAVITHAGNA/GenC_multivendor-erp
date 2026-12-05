import { Request, Response, NextFunction } from 'express';
import { AppError } from '../../utils/AppError';
import { verifyAccessToken } from '../../utils/jwt.util';
import { Role } from '@prisma/client';

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Unauthorized: Missing or invalid token', 401));
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return next(new AppError('Unauthorized: Missing token', 401));
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.id,
      role: payload.role,
      vendorId: payload.vendorId ?? null,
      storeId: payload.storeId ?? null,
      customerId: payload.customerId ?? null,
    };
    next();
  } catch {
    next(new AppError('Unauthorized: Invalid or expired token', 401));
  }
};

export const authorize = (...roles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Unauthorized: User not authenticated', 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError('Forbidden: You do not have permission', 403));
    }

    next();
  };
};

/**
 * Middleware that checks if the user's storeId (from JWT) matches the storeId
 * in the request params/body. ADMIN is always allowed. Used for data scoping.
 */
export const enforceStoreScope = (paramName: string = 'storeId') => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Unauthorized: User not authenticated', 401));
    }

    // Admin bypasses all scope checks
    if (req.user.role === Role.ADMIN) {
      return next();
    }

    const targetStoreId = req.params[paramName] || req.body?.[paramName] || req.query?.[paramName];

    if (req.user.role === Role.STORE_MANAGER) {
      if (targetStoreId && targetStoreId !== req.user.storeId) {
        return next(new AppError('Forbidden: You can only access your own store data', 403));
      }
    }

    // VENDOR_MANAGER scope is checked at the service layer (requires DB lookup
    // to verify the store belongs to the vendor), not here.

    next();
  };
};

