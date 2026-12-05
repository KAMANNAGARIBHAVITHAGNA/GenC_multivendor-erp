import { CustomerType } from '@prisma/client';
import { AppError } from '../../utils/AppError';
import * as xlsx from 'xlsx';
import { ParsedCustomerRecord, ConfirmExcelUploadInput } from './customer-dashboard.types';
import { LocalStorageService } from '../../services/storage.service';
import { notificationService } from '../../services/notification/notification.service';
import { prisma } from '../../lib/prisma';

const storageService = new LocalStorageService('uploads/attachments');

export const generateExcelPreview = async (fileBuffer: Buffer, user?: any): Promise<ParsedCustomerRecord[]> => {
  try {
    const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rawData = xlsx.utils.sheet_to_json(sheet) as any[];

    const isStoreManager = user?.role === 'STORE_MANAGER';
    let managerStore: { id: string; name: string; code: string } | null = null;
    if (isStoreManager && user?.storeId) {
      managerStore = await prisma.store.findUnique({
        where: { id: user.storeId },
        select: { id: true, name: true, code: true },
      });
    }

    const parsedData: ParsedCustomerRecord[] = rawData.map((row) => {
      let parsedDate: string | undefined;
      const rawDate = row['Last Billed'] || row['Last Billed Date'];
      if (rawDate) {
        if (typeof rawDate === 'number') {
          parsedDate = new Date(Math.round((rawDate - 25569) * 86400 * 1000)).toISOString();
        } else {
          try {
            const d = new Date(rawDate);
            if (!isNaN(d.getTime())) parsedDate = d.toISOString();
          } catch {
            parsedDate = undefined;
          }
        }
      }

      const getVal = (key: string) => {
        const normalize = (k: string) => k.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        const normKey = normalize(key);
        const matchingKey = Object.keys(row).find((k) => normalize(k) === normKey);
        return matchingKey !== undefined ? row[matchingKey] : undefined;
      };

      const customerCode = String(
        row['Customer ID'] || row['CustomerID'] || row.customerCode || getVal('Customer ID') || ''
      ).trim();
      const name = String(row['Name'] || row.name || getVal('Name') || '').trim();
      const mobileNumber = String(
        row['Mobile No'] || row['Mobile'] || row.mobileNumber || getVal('Mobile No') || ''
      ).trim();
      const storeCodeRaw = String(
        row['Store Name'] || row['Store'] || row.storeCode || getVal('Store Name') || ''
      ).trim();

      const storeCode = isStoreManager && managerStore ? (storeCodeRaw || managerStore.name) : storeCodeRaw;

      return {
        customerCode,
        name,
        mobileNumber,
        creditLimit: parseFloat(row['Approved Credit Limit'] || row['Credit Limit'] || row['creditLimit']) || 0,
        outstandingAmount: parseFloat(row['OS amount'] || row.outstandingAmount || getVal('OS amount')) || 0,
        storeCode,
        lastPaymentAmount: parseFloat(row['Last recovery Amount'] || getVal('Last recovery Amount')) || undefined,
        lastPaymentDate: parsedDate,
      };
    });

    // Filter out invalid rows quickly (customerCode, name, mobileNumber required; storeCode required for admin)
    return parsedData.filter((r) => r.customerCode && r.name && r.mobileNumber && (r.storeCode || isStoreManager));
  } catch {
    throw new AppError('Failed to parse Excel file', 400);
  }
};

export const confirmExcelUpload = async (data: ConfirmExcelUploadInput, user?: any) => {
  const isStoreManager = user?.role === 'STORE_MANAGER';
  const managerStoreId = isStoreManager ? user?.storeId : undefined;

  if (isStoreManager && !managerStoreId) {
    throw new AppError('Store Manager has no assigned store', 400);
  }

  // Pre-fetch all stores in memory once (eliminates 100+ sequential DB roundtrips)
  const allStores = await prisma.store.findMany({ select: { id: true, code: true, name: true } });
  const storeMap = new Map<string, { id: string; name: string; code: string }>();
  allStores.forEach((s) => {
    storeMap.set(s.id, s);
    storeMap.set(s.code.trim().toLowerCase(), s);
    storeMap.set(s.name.trim().toLowerCase(), s);
  });

  // Pre-fetch all pending queue items in memory once (eliminates another 100+ DB roundtrips)
  const existingPending = await prisma.customerSyncQueue.findMany({
    where: {
      status: 'PENDING',
      ...(managerStoreId ? { storeId: managerStoreId } : {}),
    },
    select: { id: true, storeId: true, customerCode: true },
  });
  const pendingMap = new Map<string, string>();
  existingPending.forEach((p) => pendingMap.set(`${p.storeId}:${p.customerCode}`, p.id));

  return await prisma.$transaction(
    async (tx) => {
      let queuedCount = 0;

      for (const record of data.records) {
        let targetStoreId: string | undefined;

        if (isStoreManager) {
          // Store Manager can ONLY add to their own assigned store
          targetStoreId = managerStoreId;
        } else {
          // Admin can add to any store by name or code
          const lookupKey = (record.storeCode || '').trim().toLowerCase();
          const found = lookupKey ? storeMap.get(lookupKey) : (allStores.length === 1 ? allStores[0] : undefined);
          if (!found) {
            if (!lookupKey && allStores.length > 0) {
              targetStoreId = allStores[0].id;
            } else {
              throw new AppError(`Store with code or name '${record.storeCode}' not found`, 400);
            }
          } else {
            targetStoreId = found.id;
          }
        }

        if (!targetStoreId) {
          throw new AppError('Store ID could not be determined', 400);
        }

        const existingPendingId = pendingMap.get(`${targetStoreId}:${record.customerCode}`);

        if (existingPendingId) {
          await tx.customerSyncQueue.update({
            where: { id: existingPendingId },
            data: {
              name: record.name,
              mobileNumber: record.mobileNumber,
              creditLimit: record.creditLimit,
              outstandingAmount: record.outstandingAmount,
              lastPaymentAmount: record.lastPaymentAmount,
              lastPaymentDate: record.lastPaymentDate ? new Date(record.lastPaymentDate) : null,
            },
          });
        } else {
          const created = await tx.customerSyncQueue.create({
            data: {
              storeId: targetStoreId,
              customerCode: record.customerCode,
              name: record.name,
              mobileNumber: record.mobileNumber,
              creditLimit: record.creditLimit,
              outstandingAmount: record.outstandingAmount,
              lastPaymentAmount: record.lastPaymentAmount,
              lastPaymentDate: record.lastPaymentDate ? new Date(record.lastPaymentDate) : null,
              status: 'PENDING',
            },
          });
          pendingMap.set(`${targetStoreId}:${record.customerCode}`, created.id);
        }
        queuedCount++;
      }

      return { queuedCount };
    },
    {
      timeout: 60000,
      maxWait: 15000,
    },
  );
};

export const executeSync = async (storeId: string, syncedBy?: string) => {
  const store = await prisma.store.findUnique({ where: { id: storeId } });
  if (!store) throw new AppError('Store not found', 404);

  if (store.registrationPaymentStatus !== 'PAID' || !store.isSyncEnabled) {
    throw new AppError(
      'Customer Data Sync is disabled until Store Registration Payment is cleared.',
      403,
    );
  }

  const inProgressHistory = await prisma.customerSyncHistory.findFirst({
    where: { storeId, status: 'PROCESSING' },
  });
  if (inProgressHistory) {
    throw new AppError(
      'A synchronization is currently in progress for this store. Please wait a moment.',
      409,
    );
  }

  const pendingItems = await prisma.customerSyncQueue.findMany({
    where: { storeId, status: 'PENDING' },
  });

  if (pendingItems.length === 0) return { createdCount: 0, updatedCount: 0 };

  const pendingIds = pendingItems.map((p) => p.id);

  // Atomically claim these items from PENDING to PROCESSING
  const claimBatch = await prisma.customerSyncQueue.updateMany({
    where: { id: { in: pendingIds }, status: 'PENDING' },
    data: { status: 'PROCESSING' },
  });

  if (claimBatch.count === 0) {
    return { createdCount: 0, updatedCount: 0 };
  }

  const history = await prisma.customerSyncHistory.create({
    data: {
      storeId,
      syncedBy,
      totalRows: claimBatch.count,
      status: 'PROCESSING',
      startedAt: new Date(),
    },
  });

  try {
    const result = await prisma.$transaction(async (tx) => {
      let createdCount = 0;
      let updatedCount = 0;

      for (const record of pendingItems) {
        let customer = await tx.customer.findUnique({
          where: { customerCode: record.customerCode },
        });

        if (!customer) {
          customer = await tx.customer.findFirst({ where: { phone: record.mobileNumber } });
        }

        if (customer) {
          customer = await tx.customer.update({
            where: { id: customer.id },
            data: {
              name: record.name,
              phone: record.mobileNumber,
              creditLimit: record.creditLimit,
            },
          });
          updatedCount++;
        } else {
          customer = await tx.customer.create({
            data: {
              customerCode: record.customerCode,
              name: record.name,
              phone: record.mobileNumber,
              creditLimit: record.creditLimit,
              type: CustomerType.RETAIL,
            },
          });
          createdCount++;
        }

        // Idempotent Customer Outstanding handling:
        // Check if an outstanding record already exists for this customer and store
        const existingOutstanding = await tx.customerOutstanding.findFirst({
          where: {
            customerId: customer.id,
            storeId: store.id,
          },
        });

        if (existingOutstanding) {
          await tx.customerOutstanding.update({
            where: { id: existingOutstanding.id },
            data: {
              totalOutstanding: record.outstandingAmount,
              lastPaymentAmount: record.lastPaymentAmount ?? existingOutstanding.lastPaymentAmount,
              lastPaymentDate: record.lastPaymentDate ?? existingOutstanding.lastPaymentDate,
            },
          });
        } else {
          await tx.customerOutstanding.create({
            data: {
              customerId: customer.id,
              storeId: store.id,
              totalOutstanding: record.outstandingAmount,
              lastPaymentAmount: record.lastPaymentAmount || 0,
              lastPaymentDate: record.lastPaymentDate,
            },
          });
        }

        await tx.customerSyncQueue.update({
          where: { id: record.id },
          data: { status: 'SYNCED' },
        });
      }

      return { createdCount, updatedCount };
    }, {
      timeout: 60000,
    });

    await prisma.customerSyncHistory.update({
      where: { id: history.id },
      data: {
        status: 'SYNCED',
        created: result.createdCount,
        updated: result.updatedCount,
        completedAt: new Date(),
        remarks: 'Sync completed successfully',
      },
    });

    notificationService.emit('CustomerDataSynced', {
      storeId,
      storeName: store.name,
      totalRecords: pendingItems.length,
      createdCount: result.createdCount,
      updatedCount: result.updatedCount,
      failedCount: 0,
      startedAt: history.startedAt.toISOString(),
      completedAt: new Date().toISOString(),
    });

    return result;
  } catch (error: any) {
    await prisma.customerSyncHistory.update({
      where: { id: history.id },
      data: {
        status: 'FAILED',
        failed: pendingItems.length,
        completedAt: new Date(),
        remarks: error.message || 'Unknown error occurred during sync',
      },
    });

    await prisma.customerSyncQueue.updateMany({
      where: { storeId, status: 'PROCESSING' },
      data: { status: 'FAILED' },
    });

    const failureReason =
      error instanceof AppError
        ? error.message
        : 'An unexpected system error occurred during data synchronization.';

    notificationService.emit('CustomerDataSyncFailed', {
      storeId,
      storeName: store.name,
      totalRecords: pendingItems.length,
      failedCount: pendingItems.length,
      startedAt: history.startedAt.toISOString(),
      failedAt: new Date().toISOString(),
      failureReason,
    });

    throw error;
  }
};

export const uploadCustomerAttachment = async (customerId: string, file: Express.Multer.File) => {
  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new AppError('Customer not found', 404);

  const fileUrl = await storageService.uploadFile(file);

  return await prisma.customerAttachment.create({
    data: {
      customerId,
      fileName: file.originalname,
      fileUrl,
      fileType: file.mimetype,
    },
  });
};

export const deleteCustomerAttachment = async (attachmentId: string) => {
  const attachment = await prisma.customerAttachment.findUnique({ where: { id: attachmentId } });
  if (!attachment) throw new AppError('Attachment not found', 404);

  await storageService.deleteFile(attachment.fileUrl);
  await prisma.customerAttachment.delete({ where: { id: attachmentId } });
};

export const getCustomerDashboardData = async (customerId: string) => {
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    include: {
      outstandings: {
        include: { store: true },
      },
      orders: {
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { store: true },
      },
      payments: {
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { store: true },
      },
      attachments: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!customer) throw new AppError('Customer not found', 404);

  return customer;
};
