import { Request, Response, NextFunction } from "express";

export const validateBody = (requiredFields: string[]) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const missing = requiredFields.filter((field) => {
      const value = req.body?.[field];
      return value === undefined || value === null || value === "";
    });
    if (missing.length) {
      res.status(400).json({
        success: false,
        message: "Thiếu dữ liệu bắt buộc",
        fields: missing,
      });
      return;
    }
    next();
  };
