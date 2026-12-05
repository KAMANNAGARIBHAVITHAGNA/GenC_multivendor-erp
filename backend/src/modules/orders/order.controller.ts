import { Request, Response, NextFunction } from 'express';
import * as orderService from './order.service';
import { sendSuccess } from '../../utils/response.util';

export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id; // Assuming authenticate middleware attaches user
    const order = await orderService.createOrder(req.body, userId);
    sendSuccess(res, 201, 'Order created successfully', order);
  } catch (error) {
    next(error);
  }
};

export const getAllOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await orderService.getAllOrders(query);
    res.status(200).json({
      success: true,
      data: result.data,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getOrderById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await orderService.getOrderById(req.params.id as string);
    sendSuccess(res, 200, 'Order retrieved successfully', order);
  } catch (error) {
    next(error);
  }
};

export const getOrdersByCustomer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await orderService.getOrdersByCustomer(req.params.customerId as string, query);
    res.status(200).json({
      success: true,
      data: result.data,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getOrdersByStore = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await orderService.getOrdersByStore(req.params.storeId as string, query);
    res.status(200).json({
      success: true,
      data: result.data,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await orderService.updateOrderStatus(req.params.id as string, req.body);
    sendSuccess(res, 200, 'Order status updated successfully', order);
  } catch (error) {
    next(error);
  }
};

export const confirmOrderHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.id as string;
    const order = await orderService.confirmOrder(id, userId);

    sendSuccess(res, 200, 'Order confirmed successfully', order);
  } catch (error) {
    next(error);
  }
};

export const generateShippingLabelHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req.params.id as string;
    const { order, pdfBuffer } = await orderService.generateShippingLabel(id);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename=shipping-label-${order.orderNumber}.pdf`,
    );
    res.status(200).end(pdfBuffer);
  } catch (error) {
    next(error);
  }
};
