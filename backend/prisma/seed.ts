import { Role, VendorStatus, StoreStatus, CustomerStatus, CustomerType, RegistrationPaymentStatus } from '@prisma/client';
import bcrypt from 'bcrypt';
import { prisma } from '../src/lib/prisma';

async function main() {
  const commonPassword = await bcrypt.hash('Password@123', 10);

  // 1. Admin
  const adminEmail = 'admin@genc.com';
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });

  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await bcrypt.hash('Admin@123', 10),
        role: Role.ADMIN,
        firstName: 'System',
        lastName: 'Admin',
      },
    });
    console.log('Default ADMIN user created (admin@genc.com / Admin@123).');
  }

  // 2. Vendor & Vendor Manager User
  let vendor = await prisma.vendor.findFirst({ where: { email: 'vendor@genc.com' } });
  if (!vendor) {
    vendor = await prisma.vendor.create({
      data: {
        name: 'Apex Wholesale Solutions',
        email: 'vendor@genc.com',
        phone: '+91 9876543210',
        gstNumber: '27AAAAA0000A1Z5',
        address: '101 Industrial Estate',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400001',
        status: VendorStatus.ACTIVE,
      },
    });
  }

  const vmEmail = 'vendor@genc.com';
  const existingVM = await prisma.user.findUnique({ where: { email: vmEmail } });
  if (!existingVM) {
    await prisma.user.create({
      data: {
        email: vmEmail,
        passwordHash: commonPassword,
        role: Role.VENDOR_MANAGER,
        firstName: 'Vikram',
        lastName: 'Vendor',
        vendorId: vendor.id,
      },
    });
    console.log('Default VENDOR_MANAGER created (vendor@genc.com / Password@123).');
  }

  // 3. Store & Store Manager User
  let store = await prisma.store.findFirst({ where: { code: 'STR-001' } });
  if (!store) {
    store = await prisma.store.create({
      data: {
        vendorId: vendor.id,
        name: 'Central Mart Store 1',
        code: 'STR-001',
        email: 'store1@genc.com',
        phone: '+91 9876543211',
        address: 'Sector 15 Outlet',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400002',
        status: StoreStatus.ACTIVE,
        registrationPaymentStatus: RegistrationPaymentStatus.PAID,
      },
    });
  }

  const smEmail = 'store@genc.com';
  const existingSM = await prisma.user.findUnique({ where: { email: smEmail } });
  if (!existingSM) {
    await prisma.user.create({
      data: {
        email: smEmail,
        passwordHash: await bcrypt.hash('Store@123', 10),
        role: Role.STORE_MANAGER,
        firstName: 'Sanjay',
        lastName: 'StoreManager',
        vendorId: vendor.id,
        storeId: store.id,
      },
    });
    console.log('Default STORE_MANAGER created (store@genc.com / Store@123).');
  }

  // 4. Customer User & Customer Record
  const customerUserEmail = 'customer@genc.com';
  let customerUser = await prisma.user.findUnique({ where: { email: customerUserEmail } });
  if (!customerUser) {
    customerUser = await prisma.user.create({
      data: {
        email: customerUserEmail,
        passwordHash: commonPassword,
        role: Role.CUSTOMER,
        firstName: 'Rajesh',
        lastName: 'Buyer',
      },
    });
  }

  let customer = await prisma.customer.findFirst({ where: { customerCode: 'CUST-001' } });
  if (!customer) {
    customer = await prisma.customer.create({
      data: {
        customerCode: 'CUST-001',
        name: 'Rajesh Enterprises',
        phone: '+91 9876543212',
        email: customerUserEmail,
        address: '45 Retail Hub',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400003',
        creditLimit: 50000,
        type: CustomerType.WHOLESALE,
        status: CustomerStatus.ACTIVE,
        userId: customerUser.id,
      },
    });
    console.log('Default CUSTOMER created (customer@genc.com / Password@123).');
  }

  // 5. Customer Outstanding & Trust Profile
  const existingOutstanding = await prisma.customerOutstanding.findFirst({
    where: { customerId: customer.id, storeId: store.id },
  });

  if (!existingOutstanding) {
    await prisma.customerOutstanding.create({
      data: {
        customerId: customer.id,
        storeId: store.id,
        totalOutstanding: 15000,
        totalPaid: 5000,
        lastPaymentAmount: 5000,
        lastPaymentDate: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000), // 40 days ago (triggers FLAGGED status)
        creditLimitUsed: 15000,
      },
    });

    // Create Flagged Trust Profile
    await prisma.buyerTrustProfile.upsert({
      where: { customerId: customer.id },
      update: {},
      create: {
        customerId: customer.id,
        trustStatus: 'FLAGGED',
        totalOutstandingAll: 15000,
        totalPaidAll: 5000,
        vendorsWithDebt: 1,
        statusChangeReason: 'Unpaid outstanding debt past 30-day grace period',
      },
    });
    console.log('Sample outstanding debt and Flagged Trust Profile created.');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });