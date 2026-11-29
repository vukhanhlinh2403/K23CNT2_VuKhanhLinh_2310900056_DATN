import { Request, Response, NextFunction } from "express";

export interface VklAppError extends Error {
  statusCode?: number;
}

export const vklErrorMiddleware = (
  error: VklAppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const status = error.statusCode ?? 500;
  res.status(status).json({
    success: false,
    message: status === 500 ? "Đã xảy ra lỗi máy chủ" : error.message,
    ...(process.env.NODE_ENV === "development" ? { detail: error.message } : {}),
  });
};
