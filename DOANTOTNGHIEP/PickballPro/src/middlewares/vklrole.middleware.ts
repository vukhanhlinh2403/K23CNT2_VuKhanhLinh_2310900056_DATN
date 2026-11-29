import { Request, Response, NextFunction } from "express";

export const requireRole = (...roles: string[]) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as Request & { user?: { role?: string } }).user;
    if (!user) {
      res.status(401).json({ success: false, message: "Vui lòng đăng nhập" });
      return;
    }
    if (!user.role || !roles.includes(user.role)) {
      res.status(403).json({ success: false, message: "Bạn không có quyền thực hiện thao tác này" });
      return;
    }
    next();
  };
