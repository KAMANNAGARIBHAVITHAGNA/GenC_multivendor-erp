import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';
import { logger } from '../config/logger.config';
import { sendError } from '../utils/response.util';

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction,
) => {
  logger.error(`[${req.method}] ${req.url} - ${err.message}`);

  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.message);
    return;
  }

  // Handle unexpected errors
  sendError(res, 500, err.message + ' --- ' + (err.stack || ''));
};
