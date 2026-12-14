import type { Request, Response, NextFunction } from 'express';

export class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function errorHandler(
  err: Error & { statusCode?: number; code?: number },
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'An unexpected server error occurred.';

  if (err.code === 11000) {
    statusCode = 409;
    message = 'A record with that unique value already exists.';
  }

  if (statusCode >= 500) {
    console.error('[ShopHere API Error]', err);
  }

  res.status(statusCode).json({
    message,
  });
}
