import { BuyerTrustStatus, OutstandingStatus, Role } from '@prisma/client';
import { AppError } from '../../utils/AppError';
import { GetBuyerTrustQuery, UpdateTrustStatusInput } from './buyer-trust.types';
import { UserScope } from '../../types/user-scope';
import { prisma } from '../../lib/prisma';

/**
 * Recalculate a buyer's trust profile based on their outstanding records across all stores.
 * Called after any outstanding or payment change.
 */
export const recalculateTrustProfile = async (customerId: string) => {
  const outstandings = await prisma.customerOutstanding.findMany({
    where: {
      customerId,
      status: { not: OutstandingStatus.DELETED },
    },
    include: {
      store: { select: { vendorId: true } },
    },
  });

  const totalOutstandingAll = outstandings.reduce((sum, o) => sum + o.totalOutstanding, 0);
  const totalPaidAll = outstandings.reduce((sum, o) => sum + o.totalPaid, 0);

  // Count unique vendors with outstanding > paid
  const vendorIdsWithDebt = new Set(
    outstandings
      .filter((o) => o.totalOutstanding > o.totalPaid)
      .map((o) => o.store.vendorId),
  );
  const vendorsWithDebt = vendorIdsWithDebt.size;

  // Get or create trust profile
  const existing = await prisma.buyerTrustProfile.findUnique({
    where: { customerId },
  });

  if (existing) {
    // Determine if auto-flagging should apply
    let newStatus = existing.trustStatus;

    if (existing.autoFlagEnabled) {
      newStatus = computeAutoStatus(outstandings, existing.gracePeriodDays);
    }

    // Only log history if status changed
    const statusChanged = newStatus !== existing.trustStatus;

    await prisma.buyerTrustProfile.update({
      where: { customerId },
      data: {
        totalOutstandingAll,
        totalPaidAll,
        vendorsWithDebt,
        ...(statusChanged && {
          trustStatus: newStatus,
          lastStatusChange: new Date(),
          statusChangedBy: null,
          statusChangeReason: 'Auto-recalculated based on outstanding balances',
        }),
      },
    });

    if (statusChanged) {
      await prisma.buyerTrustHistory.create({
        data: {
          profileId: existing.id,
          previousStatus: existing.trustStatus,
          newStatus,
          isAutomatic: true,
          reason: 'Auto-recalculated based on outstanding balances',
        },
      });
    }
  } else {
    // Create new profile
    const autoStatus = computeAutoStatus(outstandings, 30);

    await prisma.buyerTrustProfile.create({
      data: {
        customerId,
        totalOutstandingAll,
        totalPaidAll,
        vendorsWithDebt,
        trustStatus: autoStatus,
      },
    });
  }
};

/**
 * Compute auto trust status based on outstanding records and grace period.
 */
function computeAutoStatus(
  outstandings: Array<{
    totalOutstanding: number;
    totalPaid: number;
    lastPaymentDate: Date | null;
    createdAt: Date;
  }>,
  gracePeriodDays: number,
): BuyerTrustStatus {
  const now = new Date();
  const hasUnpaidDebt = outstandings.some((o) => o.totalOutstanding > o.totalPaid);

  if (!hasUnpaidDebt) {
    return BuyerTrustStatus.GOOD_STANDING;
  }

  // Check if any debt is past grace period
  const hasPastGrace = outstandings.some((o) => {
    if (o.totalOutstanding <= o.totalPaid) return false;
    const referenceDate = o.lastPaymentDate || o.createdAt;
    const daysSince = Math.floor(
      (now.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24),
    );
    return daysSince > gracePeriodDays;
  });

  return hasPastGrace ? BuyerTrustStatus.FLAGGED : BuyerTrustStatus.WATCH_LIST;
}

/**
 * Get trust profile for a specific customer.
 * Vendors see summary only; Admin sees full detail.
 */
export const getTrustProfile = async (customerId: string, scope: UserScope) => {
  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new AppError('Customer not found', 404);

  // CUSTOMER can only see their own profile
  if (scope.role === Role.CUSTOMER && scope.customerId !== customerId) {
    throw new AppError('Forbidden: You can only view your own trust profile', 403);
  }

  let profile = await prisma.buyerTrustProfile.findUnique({
    where: { customerId },
  });

  // Auto-create if doesn't exist
  if (!profile) {
    await recalculateTrustProfile(customerId);
    profile = await prisma.buyerTrustProfile.findUnique({
      where: { customerId },
    });
  }

  if (!profile) {
    return {
      customer: {
        id: customer.id,
        name: customer.name,
        customerCode: customer.customerCode,
        phone: customer.phone,
      },
      trustStatus: BuyerTrustStatus.GOOD_STANDING,
      totalOutstandingAll: 0,
      totalPaidAll: 0,
      vendorsWithDebt: 0,
      lastStatusChange: null,
    };
  }

  const result: any = {
    customer: {
      id: customer.id,
      name: customer.name,
      customerCode: customer.customerCode,
      phone: customer.phone,
    },
    trustStatus: profile.trustStatus,
    totalOutstandingAll: profile.totalOutstandingAll,
    totalPaidAll: profile.totalPaidAll,
    vendorsWithDebt: profile.vendorsWithDebt,
    lastStatusChange: profile.lastStatusChange,
    gracePeriodDays: profile.gracePeriodDays,
    autoFlagEnabled: profile.autoFlagEnabled,
  };

  return result;
};

/**
 * Get full cross-vendor debt breakdown (Admin only).
 */
export const getTrustDetail = async (customerId: string) => {
  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new AppError('Customer not found', 404);

  const profile = await prisma.buyerTrustProfile.findUnique({
    where: { customerId },
    include: {
      history: {
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
    },
  });

  const outstandings = await prisma.customerOutstanding.findMany({
    where: {
      customerId,
      status: { not: OutstandingStatus.DELETED },
    },
    include: {
      store: {
        select: {
          id: true,
          name: true,
          code: true,
          vendor: { select: { id: true, name: true } },
        },
      },
    },
  });

  return {
    customer: {
      id: customer.id,
      name: customer.name,
      customerCode: customer.customerCode,
      phone: customer.phone,
      email: customer.email,
      creditLimit: customer.creditLimit,
    },
    trustProfile: profile,
    outstandingBreakdown: outstandings.map((o) => ({
      storeId: o.store.id,
      storeName: o.store.name,
      storeCode: o.store.code,
      vendorId: o.store.vendor.id,
      vendorName: o.store.vendor.name,
      totalOutstanding: o.totalOutstanding,
      totalPaid: o.totalPaid,
      lastPaymentAmount: o.lastPaymentAmount,
      lastPaymentDate: o.lastPaymentDate,
      creditLimitUsed: o.creditLimitUsed,
      status: o.status,
    })),
  };
};

/**
 * Admin: manually override a buyer's trust status.
 */
export const updateTrustStatus = async (
  customerId: string,
  data: UpdateTrustStatusInput,
  userId: string,
) => {
  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new AppError('Customer not found', 404);

  let profile = await prisma.buyerTrustProfile.findUnique({
    where: { customerId },
  });

  if (!profile) {
    await recalculateTrustProfile(customerId);
    profile = await prisma.buyerTrustProfile.findUnique({
      where: { customerId },
    });
  }

  if (!profile) throw new AppError('Could not create trust profile', 500);

  const previousStatus = profile.trustStatus;

  const updated = await prisma.buyerTrustProfile.update({
    where: { customerId },
    data: {
      trustStatus: data.trustStatus,
      lastStatusChange: new Date(),
      statusChangedBy: userId,
      statusChangeReason: data.reason || `Manually set to ${data.trustStatus}`,
      // Disable auto-flag when admin manually overrides
      autoFlagEnabled: false,
    },
  });

  await prisma.buyerTrustHistory.create({
    data: {
      profileId: profile.id,
      previousStatus,
      newStatus: data.trustStatus,
      changedBy: userId,
      reason: data.reason || `Manually set to ${data.trustStatus}`,
      isAutomatic: false,
    },
  });

  return updated;
};

/**
 * List flagged buyers (with pagination).
 */
export const getFlaggedBuyers = async (query: GetBuyerTrustQuery, scope: UserScope) => {
  const {
    page = 1,
    limit = 10,
    trustStatus,
    searchCustomerName,
    searchCustomerCode,
    sortBy = 'updatedAt',
    sortOrder = 'desc',
  } = query;

  const where: any = {};

  // Default to showing non-good-standing if no filter
  if (trustStatus) {
    where.trustStatus = trustStatus;
  } else {
    where.trustStatus = { not: BuyerTrustStatus.GOOD_STANDING };
  }

  if (searchCustomerName || searchCustomerCode) {
    where.customer = {
      ...(searchCustomerName && { name: { contains: searchCustomerName, mode: 'insensitive' } }),
      ...(searchCustomerCode && {
        customerCode: { contains: searchCustomerCode, mode: 'insensitive' },
      }),
    };
  }

  // Scope: VM/SM see only buyers who have outstandings at their stores
  if (scope.role !== Role.ADMIN) {
    const storeFilter: any = {};
    if (scope.storeId) {
      storeFilter.storeId = scope.storeId;
    } else if (scope.vendorId) {
      storeFilter.store = { vendorId: scope.vendorId };
    }

    // Get customer IDs with outstandings in scope
    const scopedOutstandings = await prisma.customerOutstanding.findMany({
      where: {
        ...storeFilter,
        status: { not: OutstandingStatus.DELETED },
      },
      select: { customerId: true },
      distinct: ['customerId'],
    });

    const scopedCustomerIds = scopedOutstandings.map((o) => o.customerId);
    where.customerId = { in: scopedCustomerIds };
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [total, profiles] = await Promise.all([
    prisma.buyerTrustProfile.count({ where }),
    prisma.buyerTrustProfile.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy: { [sortBy]: sortOrder },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            customerCode: true,
            phone: true,
            creditLimit: true,
          },
        },
      },
    }),
  ]);

  return {
    total,
    page: Number(page),
    limit: Number(limit),
    totalPages: Math.ceil(total / Number(limit)),
    data: profiles,
  };
};

/**
 * System-wide trust statistics (Admin only).
 */
export const getTrustStats = async () => {
  const [goodStanding, watchList, flagged, blacklisted, totalProfiles] = await Promise.all([
    prisma.buyerTrustProfile.count({ where: { trustStatus: BuyerTrustStatus.GOOD_STANDING } }),
    prisma.buyerTrustProfile.count({ where: { trustStatus: BuyerTrustStatus.WATCH_LIST } }),
    prisma.buyerTrustProfile.count({ where: { trustStatus: BuyerTrustStatus.FLAGGED } }),
    prisma.buyerTrustProfile.count({ where: { trustStatus: BuyerTrustStatus.BLACKLISTED } }),
    prisma.buyerTrustProfile.count(),
  ]);

  const totalOutstanding = await prisma.buyerTrustProfile.aggregate({
    _sum: { totalOutstandingAll: true, totalPaidAll: true },
  });

  return {
    totalProfiles,
    byStatus: { goodStanding, watchList, flagged, blacklisted },
    totals: {
      totalOutstandingAll: totalOutstanding._sum.totalOutstandingAll || 0,
      totalPaidAll: totalOutstanding._sum.totalPaidAll || 0,
      netOutstanding:
        (totalOutstanding._sum.totalOutstandingAll || 0) -
        (totalOutstanding._sum.totalPaidAll || 0),
    },
  };
};
