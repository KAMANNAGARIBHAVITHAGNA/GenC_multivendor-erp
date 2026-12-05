import { Role } from '@prisma/client';

/**
 * Represents the resolved scope of an authenticated user.
 * Used by services to filter data according to the user's role and ownership.
 */
export interface UserScope {
  userId: string;
  role: Role;
  vendorId?: string | null;
  storeId?: string | null;
  customerId?: string | null;
}

/**
 * Helper to extract UserScope from Express req.user.
 * Should only be called after authenticate middleware has run.
 */
export function getUserScope(user: Express.Request['user']): UserScope {
  if (!user) {
    throw new Error('User not authenticated');
  }
  return {
    userId: user.id,
    role: user.role,
    vendorId: user.vendorId ?? null,
    storeId: user.storeId ?? null,
    customerId: user.customerId ?? null,
  };
}
