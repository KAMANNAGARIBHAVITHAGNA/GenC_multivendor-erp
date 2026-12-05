import { Request, Response, NextFunction } from 'express';
import * as buyerTrustService from './buyer-trust.service';
import { sendSuccess } from '../../utils/response.util';
import { getUserScope } from '../../types/user-scope';

export const getTrustProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const scope = getUserScope(req.user);
    const customerId = req.params.customerId as string;
    const result = await buyerTrustService.getTrustProfile(customerId, scope);
    sendSuccess(res, 200, 'Trust profile retrieved', result);
  } catch (error) {
    next(error);
  }
};

export const getTrustDetail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const customerId = req.params.customerId as string;
    const result = await buyerTrustService.getTrustDetail(customerId);
    sendSuccess(res, 200, 'Trust detail retrieved', result);
  } catch (error) {
    next(error);
  }
};

export const updateTrustStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const customerId = req.params.customerId as string;
    const result = await buyerTrustService.updateTrustStatus(
      customerId,
      req.body,
      req.user!.id,
    );
    sendSuccess(res, 200, 'Trust status updated', result);
  } catch (error) {
    next(error);
  }
};

export const getFlaggedBuyers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const scope = getUserScope(req.user);
    const result = await buyerTrustService.getFlaggedBuyers(req.query as any, scope);
    sendSuccess(res, 200, 'Flagged buyers retrieved', result);
  } catch (error) {
    next(error);
  }
};

export const getTrustStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await buyerTrustService.getTrustStats();
    sendSuccess(res, 200, 'Trust statistics retrieved', result);
  } catch (error) {
    next(error);
  }
};

