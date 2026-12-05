import { PaymentMethod, Role } from '@prisma/client';
import { sign } from 'jsonwebtoken';
import { prisma } from './src/lib/prisma';
const BASE_URL = 'http://localhost:5000/api/v1';

async function request(url: string, method: string, headers: any, body?: any) {
  const options: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  };
  if (body) {
    options.body = JSON.stringify(body);
  }
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(JSON.stringify(data));
  }
  return data;
}

async function runTests() {
  console.log('--- STARTING PAYMENT API TESTS ---');

  try {
    // 1. Generate an Admin JWT Token directly
    const admin = await prisma.user.findFirst({ where: { role: Role.ADMIN } });
    if (!admin) throw new Error('No admin user found in DB');

    const token = sign(
      { id: admin.id, role: admin.role },
      process.env.JWT_SECRET || 'fallback_secret',
      {
        expiresIn: '1h',
      },
    );
    const headers = { Authorization: `Bearer ${token}` };

    console.log('✅ Generated JWT Token');

    // 2. Create Dummy Data via Prisma
    const vendor = await prisma.vendor.create({
      data: {
        name: 'Test Vendor ' + Date.now(),
        email: `vendor_${Date.now()}@test.com`,
        phone: `999${Date.now().toString().slice(-7)}`,
        address: 'Test Vendor Addr',
        city: 'Test City',
        state: 'Test State',
        pincode: '123456',
      },
    });

    const store = await prisma.store.create({
      data: {
        code: `ST${Date.now().toString().slice(-4)}`,
        name: 'Test Store',
        vendorId: vendor.id,
        email: `store_${Date.now()}@test.com`,
        phone: `777${Date.now().toString().slice(-7)}`,
        address: 'Test Store Addr',
        city: 'Test City',
        state: 'Test State',
        pincode: '123456',
      },
    });

    const customer = await prisma.customer.create({
      data: {
        customerCode: `CUS${Date.now().toString().slice(-4)}`,
        name: 'Test Customer',
        phone: `888${Date.now().toString().slice(-7)}`,
        creditLimit: 5000,
        address: 'Test Customer Addr',
        city: 'Test City',
        state: 'Test State',
        pincode: '123456',
      },
    });

    const outstanding = await prisma.customerOutstanding.create({
      data: {
        customerId: customer.id,
        storeId: store.id,
        totalOutstanding: 1000.0, // Hardcode a balance to pay off
        creditLimitUsed: 1000.0,
      },
    });

    const order = await prisma.order.create({
      data: {
        orderNumber: `ORD${Date.now().toString().slice(-4)}`,
        customerId: customer.id,
        storeId: store.id,
        subtotal: 900.0,
        tax: 100.0,
        discount: 0.0,
        totalAmount: 1000.0,
        paymentMethod: PaymentMethod.CREDIT,
      },
    });

    console.log('✅ Created dummy Store, Customer, Outstanding (Balance: 1000), and Order');

    // 3. Test POST /api/v1/payments
    console.log('\n[TEST] POST /api/v1/payments');
    const createRes = await request(`${BASE_URL}/payments`, 'POST', headers, {
      customerId: customer.id,
      storeId: store.id,
      customerOutstandingId: outstanding.id,
      orderId: order.id,
      amount: 400.0,
      paymentMethod: 'UPI',
      referenceNumber: 'REF123456',
      remarks: 'Partial Payment',
    });
    const payment = createRes.data;
    console.log('✅ Payment Created:', payment.paymentNumber, '| Amount:', payment.amount);

    // 4. Test GET /api/v1/payments
    console.log('\n[TEST] GET /api/v1/payments');
    const getAllRes = await request(`${BASE_URL}/payments`, 'GET', headers);
    console.log('✅ Retrieved all payments. Total count:', getAllRes.meta.total);

    // 5. Test GET /api/v1/payments/:id
    console.log(`\n[TEST] GET /api/v1/payments/${payment.id}`);
    await request(`${BASE_URL}/payments/${payment.id}`, 'GET', headers);
    console.log('✅ Retrieved payment by ID successfully');

    // 6. Test GET /api/v1/payments/customer/:customerId
    console.log(`\n[TEST] GET /api/v1/payments/customer/${customer.id}`);
    const getByCusRes = await request(
      `${BASE_URL}/payments/customer/${customer.id}`,
      'GET',
      headers,
    );
    console.log('✅ Retrieved customer payments. Count:', getByCusRes.data.length);

    // 7. Test GET /api/v1/payments/store/:storeId
    console.log(`\n[TEST] GET /api/v1/payments/store/${store.id}`);
    const getByStoreRes = await request(`${BASE_URL}/payments/store/${store.id}`, 'GET', headers);
    console.log('✅ Retrieved store payments. Count:', getByStoreRes.data.length);

    // 8. Test GET /api/v1/payments/order/:orderId
    console.log(`\n[TEST] GET /api/v1/payments/order/${order.id}`);
    const getByOrderRes = await request(`${BASE_URL}/payments/order/${order.id}`, 'GET', headers);
    console.log('✅ Retrieved order payments. Count:', getByOrderRes.data.length);

    // 9. Test GET /api/v1/payments/:id/receipt
    console.log(`\n[TEST] GET /api/v1/payments/${payment.id}/receipt`);
    const getReceiptRes = await request(
      `${BASE_URL}/payments/${payment.id}/receipt`,
      'GET',
      headers,
    );
    console.log('✅ Retrieved payment receipt successfully');
    console.log(getReceiptRes.data);

    console.log('\n🎉 ALL TESTS PASSED SUCCESSFULLY!');
  } catch (error: any) {
    console.error('❌ Test failed:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
