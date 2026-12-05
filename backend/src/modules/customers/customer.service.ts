import { CustomerStatus, CustomerType } from '@prisma/client';
import * as xlsx from 'xlsx';
import { AppError } from '../../utils/AppError';
import { CreateCustomerInput, UpdateCustomerInput, GetCustomerQuery } from './customer.types';
import { prisma } from '../../lib/prisma';

const generateCustomerCode = async (): Promise<string> => {
  const count = await prisma.customer.count();
  const highestCustomer = await prisma.customer.findFirst({
    orderBy: { createdAt: 'desc' },
  });

  let nextNumber = count + 1;

  if (highestCustomer && highestCustomer.customerCode) {
    const match = highestCustomer.customerCode.match(/\d+/);
    if (match) {
      const parsed = parseInt(match[0], 10);
      if (parsed >= nextNumber) {
        nextNumber = parsed + 1;
      }
    }
  }

  return `CUS${nextNumber.toString().padStart(6, '0')}`;
};

export const createCustomer = async (data: any) => {
  const existingPhone = await prisma.customer.findUnique({ where: { phone: data.phone } });
  if (existingPhone) {
    throw new AppError('Customer with this phone already exists', 409);
  }

  const cleanEmail = data.email && typeof data.email === 'string' && data.email.trim() ? data.email.trim() : null;

  if (cleanEmail) {
    const existingEmail = await prisma.customer.findUnique({ where: { email: cleanEmail } });
    if (existingEmail) {
      throw new AppError('Customer with this email already exists', 409);
    }
  }

  const {
    storeId,
    outstandingAmount,
    lastRecoveryAmount,
    customerCode: customCode,
    email,
    lastBilledDate,
    ...restCustomerData
  } = data;

  const parsedLastBilledDate = lastBilledDate ? new Date(lastBilledDate) : null;
  const validBilledDate =
    parsedLastBilledDate && !isNaN(parsedLastBilledDate.getTime()) ? parsedLastBilledDate : null;

  let attempts = 0;
  while (attempts < 5) {
    try {
      const generatedCode =
        customCode && customCode.trim() ? customCode.trim() : await generateCustomerCode();
      const newCustomer = await prisma.customer.create({
        data: {
          ...restCustomerData,
          email: cleanEmail,
          lastBilledDate: validBilledDate,
          customerCode: generatedCode,
        },
      });

      // If storeId is provided with initial outstanding debt or recovery amount, record ledger
      if (storeId && (outstandingAmount || lastRecoveryAmount)) {
        await prisma.customerOutstanding.create({
          data: {
            customerId: newCustomer.id,
            storeId,
            totalOutstanding: Number(outstandingAmount) || 0,
            totalPaid: Number(lastRecoveryAmount) || 0,
            lastPaymentAmount: Number(lastRecoveryAmount) || 0,
            lastPaymentDate: lastRecoveryAmount ? new Date() : null,
            creditLimitUsed: Number(outstandingAmount) || 0,
          },
        });
      }

      return newCustomer;
    } catch (err: any) {
      if (err?.code === 'P2002' && err?.meta?.target?.includes('customerCode')) {
        attempts++;
        if (attempts >= 5) {
          throw new AppError('Failed to generate a unique customer code', 500);
        }
      } else {
        throw err;
      }
    }
  }
};

export const getAllCustomers = async (query: GetCustomerQuery) => {
  const {
    page = 1,
    limit = 10,
    search,
    phone,
    email,
    city,
    status,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = query;

  const where: any = {
    status: status || { not: CustomerStatus.DELETED },
  };

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { customerCode: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (phone) {
    where.phone = { contains: phone, mode: 'insensitive' };
  }
  if (email) {
    where.email = { contains: email, mode: 'insensitive' };
  }
  if (city) {
    where.city = { contains: city, mode: 'insensitive' };
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [total, customers] = await Promise.all([
    prisma.customer.count({ where }),
    prisma.customer.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy: { [sortBy as string]: sortOrder },
      include: {
        outstandings: {
          select: {
            id: true,
            storeId: true,
            totalOutstanding: true,
            totalPaid: true,
            store: { select: { id: true, name: true, code: true } },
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
    data: customers,
  };
};

export const getCustomerById = async (id: string) => {
  const customer = await prisma.customer.findUnique({
    where: { id },
  });

  if (!customer || customer.status === CustomerStatus.DELETED) {
    throw new AppError('Customer not found', 404);
  }

  return customer;
};

export const updateCustomer = async (id: string, data: any) => {
  const existingCustomer = await getCustomerById(id);

  if (data.phone && data.phone !== existingCustomer.phone) {
    const existingPhone = await prisma.customer.findUnique({ where: { phone: data.phone } });
    if (existingPhone) {
      throw new AppError('Customer with this phone already exists', 409);
    }
  }

  const cleanEmail =
    data.email !== undefined
      ? data.email && typeof data.email === 'string' && data.email.trim()
        ? data.email.trim()
        : null
      : undefined;

  if (cleanEmail && cleanEmail !== existingCustomer.email) {
    const existingEmail = await prisma.customer.findUnique({ where: { email: cleanEmail } });
    if (existingEmail) {
      throw new AppError('Customer with this email already exists', 409);
    }
  }

  const updateData = { ...data };
  if (data.email !== undefined) {
    updateData.email = cleanEmail;
  }

  return await prisma.customer.update({ where: { id }, data: updateData });
};

export const updateCustomerStatus = async (id: string, status: CustomerStatus) => {
  await getCustomerById(id);
  return await prisma.customer.update({ where: { id }, data: { status } });
};

export const softDeleteCustomer = async (id: string) => {
  await getCustomerById(id);
  await prisma.customer.update({ where: { id }, data: { status: CustomerStatus.DELETED } });
};

export const previewCustomerImport = async (fileBuffer: Buffer, user?: any) => {
  const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rawData = xlsx.utils.sheet_to_json(sheet) as any[];

  const stores = await prisma.store.findMany({ select: { id: true, name: true, code: true } });
  const storeMap = new Map<string, { id: string; name: string; code: string }>();
  stores.forEach((s) => {
    storeMap.set(s.code.toLowerCase(), s);
    storeMap.set(s.name.toLowerCase(), s);
  });

  const isStoreManager = user?.role === 'STORE_MANAGER';
  let defaultStore: { id: string; name: string; code: string } | undefined;
  if (isStoreManager && user?.storeId) {
    defaultStore = stores.find((s) => s.id === user.storeId);
  }

  const records = rawData.map((row, index) => {
    const errors: string[] = [];
    const getVal = (key: string) => {
      const normalize = (k: string) => k.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
      const normKey = normalize(key);
      const matchingKey = Object.keys(row).find((k) => normalize(k) === normKey);
      return matchingKey !== undefined ? row[matchingKey] : undefined;
    };

    const customerCodeRaw = getVal('Customer ID') || getVal('CustomerID') || getVal('Customer Code') || getVal('Code');
    const nameRaw = getVal('Name') || getVal('Customer Name');
    const phoneRaw = getVal('Mobile No') || getVal('Mobile') || getVal('Phone') || getVal('Contact');
    const osRaw = getVal('OS amount') || getVal('Outstanding') || getVal('OS') || getVal('Outstanding Amount');
    const storeRaw = getVal('Store Name') || getVal('Store') || getVal('Store Code');
    const commAddress = getVal('Communication Address') || getVal('Address') || getVal('Comm Address');
    const permAddress = getVal('Permanent Adress') || getVal('Permanent Address') || getVal('Perm Address');
    const linkedFinance = getVal('Linked Finance') || getVal('Finance Linked');
    const financeName = getVal('Finance Name');
    const recoveryAmount = getVal('Last recovery Amount') || getVal('Recovery Amount') || getVal('Last Payment');
    const lastBilled = getVal('Last Billed') || getVal('Last Billed Date');

    const customerCode = customerCodeRaw ? String(customerCodeRaw).trim() : `CUST-${Date.now().toString().slice(-4)}${index + 1}`;
    const name = nameRaw ? String(nameRaw).trim() : '';
    const phone = phoneRaw ? String(phoneRaw).trim() : '';
    const outstandingAmount = Number(osRaw) || 0;
    const lastPaymentAmount = Number(recoveryAmount) || 0;

    if (!name) errors.push('Customer Name is required');
    if (!phone) errors.push('Mobile No is required');

    let resolvedStore = defaultStore;
    if (storeRaw) {
      const sStr = String(storeRaw).trim().toLowerCase();
      if (storeMap.has(sStr)) {
        resolvedStore = storeMap.get(sStr);
      }
    }

    if (isStoreManager) {
      resolvedStore = defaultStore;
    } else if (!resolvedStore && stores.length > 0) {
      resolvedStore = stores[0];
    }

    if (!resolvedStore) {
      errors.push('Target store not found');
    }

    let parsedLastBilled: string | undefined;
    if (lastBilled) {
      if (typeof lastBilled === 'number') {
        parsedLastBilled = new Date(Math.round((lastBilled - 25569) * 86400 * 1000)).toISOString();
      } else {
        parsedLastBilled = new Date(lastBilled).toISOString();
      }
    }

    const isFinance =
      linkedFinance === true ||
      String(linkedFinance).toLowerCase() === 'yes' ||
      String(linkedFinance).toLowerCase() === 'true';

    const data = {
      customerCode,
      name,
      phone,
      outstandingAmount,
      storeId: resolvedStore?.id,
      storeName: resolvedStore?.name,
      storeCode: resolvedStore?.code,
      address: commAddress ? String(commAddress).trim() : undefined,
      permanentAddress: permAddress ? String(permAddress).trim() : undefined,
      isLinkedFinance: isFinance,
      financeName: financeName ? String(financeName).trim() : undefined,
      lastPaymentAmount,
      lastBilledDate: parsedLastBilled,
    };

    return {
      rowNumber: index + 1,
      isValid: errors.length === 0,
      errors,
      data,
    };
  });

  const validRows = records.filter((r) => r.isValid).length;
  const invalidRows = records.length - validRows;

  return {
    totalRows: records.length,
    validRows,
    invalidRows,
    records,
  };
};

export const confirmCustomerImport = async (data: any[], user?: any) => {
  let imported = 0;
  let updated = 0;
  let failed = 0;
  const rowErrors: Array<{ rowNumber: number; customerCode: string; error: string }> = [];

  const isStoreManager = user?.role === 'STORE_MANAGER';
  const managerStoreId = isStoreManager ? user.storeId : undefined;

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    try {
      const targetStoreId = managerStoreId || row.storeId;
      if (!targetStoreId) throw new Error('Target store ID is missing');

      let customer = await prisma.customer.findFirst({
        where: {
          OR: [
            { customerCode: row.customerCode },
            { phone: row.phone },
          ],
        },
      });

      if (customer) {
        customer = await prisma.customer.update({
          where: { id: customer.id },
          data: {
            name: row.name,
            phone: row.phone,
            address: row.address ?? customer.address,
            permanentAddress: row.permanentAddress ?? customer.permanentAddress,
            isLinkedFinance: row.isLinkedFinance ?? customer.isLinkedFinance,
            financeName: row.financeName ?? customer.financeName,
            lastBilledDate: row.lastBilledDate ? new Date(row.lastBilledDate) : customer.lastBilledDate,
          },
        });
        updated++;
      } else {
        customer = await prisma.customer.create({
          data: {
            customerCode: row.customerCode,
            name: row.name,
            phone: row.phone,
            type: CustomerType.RETAIL,
            address: row.address || null,
            permanentAddress: row.permanentAddress || null,
            isLinkedFinance: !!row.isLinkedFinance,
            financeName: row.financeName || null,
            lastBilledDate: row.lastBilledDate ? new Date(row.lastBilledDate) : null,
          },
        });
        imported++;
      }

      // Idempotently upsert customer outstanding balance
      const existingOutstanding = await prisma.customerOutstanding.findFirst({
        where: {
          customerId: customer.id,
          storeId: targetStoreId,
        },
      });

      if (existingOutstanding) {
        await prisma.customerOutstanding.update({
          where: { id: existingOutstanding.id },
          data: {
            totalOutstanding: Number(row.outstandingAmount) || 0,
            lastPaymentAmount: Number(row.lastPaymentAmount) || existingOutstanding.lastPaymentAmount,
            lastPaymentDate: row.lastBilledDate ? new Date(row.lastBilledDate) : existingOutstanding.lastPaymentDate,
          },
        });
      } else {
        await prisma.customerOutstanding.create({
          data: {
            customerId: customer.id,
            storeId: targetStoreId,
            totalOutstanding: Number(row.outstandingAmount) || 0,
            lastPaymentAmount: Number(row.lastPaymentAmount) || 0,
            lastPaymentDate: row.lastBilledDate ? new Date(row.lastBilledDate) : null,
          },
        });
      }
    } catch (err: any) {
      failed++;
      rowErrors.push({
        rowNumber: i + 1,
        customerCode: row.customerCode || 'UNKNOWN',
        error: err.message || 'Error processing customer row',
      });
    }
  }

  return {
    totalRows: data.length,
    imported,
    updated,
    failed,
    rowErrors,
  };
};
