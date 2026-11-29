import { Response } from "express";

export const successResponse = <T>(
  res: Response,
  data: T,
  message = "Thành công",
  statusCode = 200
) => res.status(statusCode).json({ success: true, message, data });

export const errorResponse = (
  res: Response,
  message = "Có lỗi xảy ra",
  statusCode = 400,
  errors?: unknown
) => res.status(statusCode).json({
  success: false,
  message,
  ...(errors === undefined ? {} : { errors }),
});
