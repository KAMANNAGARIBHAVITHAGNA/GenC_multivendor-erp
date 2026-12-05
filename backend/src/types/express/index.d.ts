import { Role } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: Role;
        vendorId?: string | null;
        storeId?: string | null;
        customerId?: string | null;
      };
    }
  }
}
