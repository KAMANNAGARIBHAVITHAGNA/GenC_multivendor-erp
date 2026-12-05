import {
  PaymentMethod,
  PaymentStatus,
  OrderStatus,
  CustomerStatus,
  StoreStatus,
  Prisma,
} from '@prisma/client';
import { AppError } from '../../utils/AppError';
import { CreateOrderInput, UpdateOrderStatusInput, GetOrdersQuery } from './order.types';
import { prisma } from '../../lib/prisma';

const generateOrderNumber = async (): Promise<string> => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const latestOrder = await prisma.order.findFirst({
    where: { orderNumber: { startsWith: `ORD-${dateStr}` } },
    orderBy: { createdAt: 'desc' },
  });

  let seq = 1;
  if (latestOrder) {
    const parts = latestOrder.orderNumber.split('-');
    seq = parseInt(parts[2], 10) + 1;
  }
  return `ORD-${dateStr}-${seq.toString().padStart(6, '0')}`;
};

export const createOrder = async (data: CreateOrderInput, userId?: string) => {
  return await prisma.$transaction(async (tx) => {
    // 1. Validate Customer
    const customer = await tx.customer.findUnique({ where: { id: data.customerId } });
    if (!customer) throw new AppError('Customer not found', 404);
    if (customer.status !== CustomerStatus.ACTIVE)
      throw new AppError('Customer is not active', 400);

    // 2. Validate Store
    const store = await tx.store.findUnique({ where: { id: data.storeId } });
    if (!store) throw new AppError('Store not found', 404);
    if (store.status !== StoreStatus.ACTIVE) throw new AppError('Store is not active', 400);

    let subtotal = 0;
    const orderItemsData: Prisma.OrderItemCreateManyOrderInput[] = [];

    // 3, 4, 5, 6. Validate Products, Pricing, Inventory & Calculate
    for (const item of data.items) {
      const product = await tx.product.findUnique({ where: { id: item.productId } });
      if (!product) throw new AppError(`Product ${item.productId} not found`, 404);
      if (product.status !== 'ACTIVE')
        throw new AppError(`Product ${product.name} is not active`, 400);

      const pricing = await tx.pricing.findUnique({
        where: { storeId_productId: { storeId: data.storeId, productId: item.productId } },
      });
      if (!pricing || pricing.status !== 'ACTIVE') {
        throw new AppError(
          `Active pricing not found for Product ${product.name} in this Store`,
          400,
        );
      }

      const inventory = await tx.inventory.findUnique({
        where: { storeId_productId: { storeId: data.storeId, productId: item.productId } },
      });
      if (!inventory)
        throw new AppError(`Inventory record not found for Product ${product.name}`, 404);
      if (inventory.quantity < item.quantity) {
        throw new AppError(
          `Insufficient Inventory for Product ${product.name}. Requested: ${item.quantity}, Available: ${inventory.quantity}`,
          400,
        );
      }

      const itemUnitPrice = pricing.sellingPrice;
      const itemDiscount = item.discount || 0;
      const itemTax = 0; // Tax logic can be enhanced here
      const itemTotal = itemUnitPrice * item.quantity - itemDiscount + itemTax;

      if (itemTotal < 0)
        throw new AppError(`Item total cannot be negative for Product ${product.name}`, 400);

      subtotal += itemUnitPrice * item.quantity;

      orderItemsData.push({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: itemUnitPrice,
        discount: itemDiscount,
        tax: itemTax,
        total: itemTotal,
      });

      // 9. Reduce Inventory
      await tx.inventory.update({
        where: { id: inventory.id },
        data: { quantity: { decrement: item.quantity } },
      });
    }

    const orderDiscount = data.discount || 0;
    const orderTax = 0;
    const totalAmount = subtotal - orderDiscount + orderTax;

    if (totalAmount < 0) throw new AppError('Order total amount cannot be negative', 400);

    const paymentStatus =
      data.paymentMethod === PaymentMethod.CREDIT ? PaymentStatus.UNPAID : PaymentStatus.PAID;
    const orderNumber = await generateOrderNumber();

    // 7 & 8. Create Order & Items
    const order = await tx.order.create({
      data: {
        orderNumber,
        customerId: data.customerId,
        storeId: data.storeId,
        subtotal,
        discount: orderDiscount,
        tax: orderTax,
        totalAmount,
        paymentMethod: data.paymentMethod,
        paymentStatus,
        orderStatus: OrderStatus.PENDING,
        remarks: data.remarks,
        createdBy: userId,
        orderItems: {
          createMany: {
            data: orderItemsData,
          },
        },
      },
      include: {
        orderItems: true,
      },
    });

    // 10. Update Customer Outstanding if CREDIT
    if (data.paymentMethod === PaymentMethod.CREDIT) {
      const outstanding = await tx.customerOutstanding.findFirst({
        where: { customerId: data.customerId, storeId: data.storeId },
        orderBy: { createdAt: 'desc' }
      });
      if (outstanding) {
        await tx.customerOutstanding.update({
          where: { id: outstanding.id },
          data: {
            totalOutstanding: { increment: totalAmount },
            creditLimitUsed: { increment: totalAmount },
          }
        });
      } else {
        await tx.customerOutstanding.create({
          data: {
            customerId: data.customerId,
            storeId: data.storeId,
            totalOutstanding: totalAmount,
            creditLimitUsed: totalAmount,
          }
        });
      }
    }

    return order;
  });
};

export const getAllOrders = async (query: GetOrdersQuery) => {
  const {
    page = 1,
    limit = 10,
    searchOrderNumber,
    searchCustomerName,
    searchStoreName,
    customerId,
    storeId,
    paymentStatus,
    orderStatus,
    paymentMethod,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = query;

  const where: any = {};

  if (searchOrderNumber) where.orderNumber = { contains: searchOrderNumber, mode: 'insensitive' };
  if (customerId) where.customerId = customerId;
  if (storeId) where.storeId = storeId;
  if (paymentStatus) where.paymentStatus = paymentStatus;
  if (orderStatus) where.orderStatus = orderStatus;
  if (paymentMethod) where.paymentMethod = paymentMethod;

  if (searchCustomerName) {
    where.customer = { name: { contains: searchCustomerName, mode: 'insensitive' } };
  }
  if (searchStoreName) {
    where.store = { name: { contains: searchStoreName, mode: 'insensitive' } };
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      skip,
      take: Number(limit),
      orderBy: { [sortBy]: sortOrder },
      include: {
        customer: { select: { id: true, name: true, customerCode: true } },
        store: { select: { id: true, name: true, code: true } },
      },
    }),
  ]);

  return {
    total,
    page: Number(page),
    limit: Number(limit),
    totalPages: Math.ceil(total / Number(limit)),
    data: orders,
  };
};

export const getOrderById = async (id: string) => {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      customer: true,
      store: true,
      orderItems: {
        include: {
          product: {
            include: {
              brand: true,
              category: true,
            },
          },
        },
      },
    },
  });

  if (!order) throw new AppError('Order not found', 404);
  return order;
};

export const getOrdersByCustomer = async (
  customerId: string,
  query: Omit<GetOrdersQuery, 'customerId'>,
) => {
  return getAllOrders({ ...query, customerId });
};

export const getOrdersByStore = async (storeId: string, query: Omit<GetOrdersQuery, 'storeId'>) => {
  return getAllOrders({ ...query, storeId });
};

export const updateOrderStatus = async (id: string, data: UpdateOrderStatusInput) => {
  return await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id },
      include: { orderItems: true },
    });

    if (!order) throw new AppError('Order not found', 404);

    if (order.orderStatus === OrderStatus.CANCELLED) {
      throw new AppError('Order already cancelled.', 409);
    }

    if (data.orderStatus === OrderStatus.CANCELLED) {
      // 1. Restore Inventory
      for (const item of order.orderItems) {
        await tx.inventory.update({
          where: {
            storeId_productId: {
              storeId: order.storeId,
              productId: item.productId,
            },
          },
          data: { quantity: { increment: item.quantity } },
        });
      }

      // 2. Reduce Outstanding if CREDIT
      if (order.paymentMethod === PaymentMethod.CREDIT) {
        const outstanding = await tx.customerOutstanding.findFirst({
          where: {
            customerId: order.customerId,
            storeId: order.storeId,
          },
          orderBy: { createdAt: 'desc' }
        });

        if (outstanding) {
          const limitUsedUpdate =
            outstanding.creditLimitUsed >= order.totalAmount
              ? { decrement: order.totalAmount }
              : { set: 0 };
          const totalOutUpdate =
            outstanding.totalOutstanding >= order.totalAmount
              ? { decrement: order.totalAmount }
              : { set: 0 };

          await tx.customerOutstanding.update({
            where: { id: outstanding.id },
            data: {
              totalOutstanding: totalOutUpdate,
              creditLimitUsed: limitUsedUpdate,
            },
          });
        }
      }
    }

    return await tx.order.update({
      where: { id },
      data: { orderStatus: data.orderStatus },
    });
  });
};

export const confirmOrder = async (id: string, userId: string) => {
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) throw new AppError('Order not found', 404);

  if (order.orderStatus === OrderStatus.CANCELLED) {
    throw new AppError('Cannot confirm a CANCELLED order', 409);
  }
  if (order.orderStatus !== OrderStatus.PENDING) {
    throw new AppError(`Cannot confirm order in status: ${order.orderStatus}`, 409);
  }

  return await prisma.order.update({
    where: { id },
    data: {
      orderStatus: OrderStatus.CONFIRMED,
      confirmedAt: new Date(),
      confirmedBy: userId,
    },
    include: {
      customer: true,
      store: true,
      orderItems: true,
    },
  });
};

import { generateShippingLabelPDF } from '../../utils/shipping-label.util';

export const generateShippingLabel = async (id: string) => {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      store: true,
      customer: true,
      orderItems: {
        include: {
          product: true,
        },
      },
    },
  });

  if (!order) {
    throw new AppError('Order not found', 404);
  }
  if (order.orderStatus === OrderStatus.CANCELLED) {
    throw new AppError('Cannot generate shipping label for a CANCELLED order', 400);
  }
  if (order.orderItems.length === 0) {
    throw new AppError('Cannot generate shipping label for an order without items', 400);
  }

  // The operation is strictly read-only as required.
  const pdfBuffer = await generateShippingLabelPDF(order);
  return { order, pdfBuffer };
};
