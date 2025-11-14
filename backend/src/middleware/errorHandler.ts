import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export interface AppError extends Error {
  status?: number;
  details?: any;
}

export const errorHandler = (
  err: AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const status = err.status || 500;
  const message = err.message || 'Internal server error';

  logger.error('Request error', {
    method: req.method,
    path: req.path,
    status,
    message,
    details: err.details,
    stack: err.stack
  });

  res.status(status).json({
    success: false,
    error: message,
    details: err.details,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    path: req.path
  });
};
