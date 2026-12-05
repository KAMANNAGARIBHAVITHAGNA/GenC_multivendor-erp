import { Request, Response, NextFunction } from 'express';
import * as paymentService from './payment.service';
import { sendSuccess } from '../../utils/response.util';

export const createPayment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id; // Assuming authenticate middleware attaches user
    const payment = await paymentService.createPayment(req.body, userId);
    sendSuccess(res, 201, 'Payment created successfully', payment);
  } catch (error) {
    next(error);
  }
};

export const getAllPayments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await paymentService.getAllPayments(query);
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

export const getPaymentById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payment = await paymentService.getPaymentById(req.params.id as string);
    sendSuccess(res, 200, 'Payment retrieved successfully', payment);
  } catch (error) {
    next(error);
  }
};

export const getPaymentsByCustomer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await paymentService.getPaymentsByCustomer(
      req.params.customerId as string,
      query,
    );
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

export const getPaymentsByStore = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await paymentService.getPaymentsByStore(req.params.storeId as string, query);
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

export const getPaymentsByOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query as any;
    const result = await paymentService.getPaymentsByOrder(req.params.orderId as string, query);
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

export const deletePayment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Business Rule: Payments must not be deleted. Payment records are immutable.
    res.status(405).json({
      success: false,
      message: 'Method Not Allowed. Payment records are immutable and cannot be deleted.',
    });
  } catch (error) {
    next(error);
  }
};

export const getPaymentReceipt = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payment = await paymentService.getPaymentById(req.params.id as string);

    // Construct receipt object based on user requirements
    const receipt = {
      payment: {
        id: payment.id,
        paymentNumber: payment.paymentNumber,
        status: payment.status,
      },
      customer: payment.customer,
      store: payment.store,
      amount: payment.amount,
      paymentMethod: payment.paymentMethod,
      referenceNumber: payment.referenceNumber,
      paymentDate: payment.createdAt,
    };

    sendSuccess(res, 200, 'Payment receipt retrieved successfully', receipt);
  } catch (error) {
    next(error);
  }
};
