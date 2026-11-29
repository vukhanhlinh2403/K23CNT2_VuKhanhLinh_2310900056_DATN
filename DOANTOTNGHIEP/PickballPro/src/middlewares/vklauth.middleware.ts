import { Request, Response, NextFunction } from 'express';
import { AuthPayload, verifyAccessToken } from '../utils/vklsecurity';
import pool from '../config/vkldatabase';
import { RowDataPacket } from 'mysql2';

declare global {
    namespace Express {
        interface Request {
            user?: AuthPayload;
        }
    }
}

export async function authenticate(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const header = req.headers.authorization;

    if (!header?.startsWith('Bearer ')) {
        return res.status(401).json({
            success: false,
            message: 'Vui lòng đăng nhập'
        });
    }

    try {
        const payload = verifyAccessToken(header.slice(7));

        const [rows] = await pool.execute<RowDataPacket[]>(
            "SELECT vkl_ma_nguoi_dung,vkl_email,vkl_ho_ten,vkl_vai_tro,vkl_trang_thai FROM vkl_nguoi_dung WHERE vkl_ma_nguoi_dung=? LIMIT 1",
            [payload.userId]
        );

        if (!rows.length || rows[0].vkl_trang_thai !== 'active') {
            return res.status(401).json({
                success: false,
                message: 'Tài khoản không tồn tại hoặc đã bị khóa'
            });
        }

        req.user = {
            userId: Number(rows[0].vkl_ma_nguoi_dung),
            email: rows[0].vkl_email,
            fullName: rows[0].vkl_ho_ten,
            role: rows[0].vkl_vai_tro
        };

        return next();

    } catch {
        return res.status(401).json({
            success: false,
            message: 'Token không hợp lệ hoặc không thể xác thực tài khoản'
        });
    }
}

export function authorize(...roles: Array<'admin' | 'customer'>) {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Chưa xác thực'
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Bạn không có quyền thực hiện chức năng này'
            });
        }

        next();
    };
}