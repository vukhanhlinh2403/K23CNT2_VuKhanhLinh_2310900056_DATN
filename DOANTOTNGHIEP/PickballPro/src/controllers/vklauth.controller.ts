
import { Request, Response } from 'express';
import pool from '../config/vkldatabase';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import {
    hashPassword,
    signAccessToken,
    verifyPassword
} from '../utils/vklsecurity';

// ============================================
// REGISTER - ĐĂNG KÝ TÀI KHOẢN
// ============================================

export async function register(req: Request, res: Response) {
    try {
        const name = String(
            req.body.name || req.body.vkl_ho_ten || ''
        ).trim();

        const email = String(
            req.body.email || req.body.vkl_email || ''
        ).trim().toLowerCase();

        const phone = String(
            req.body.phone || req.body.vkl_so_dien_thoai || ''
        ).trim();

        const password = String(req.body.password || '');

        if (!name || !email || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Họ tên, email và mật khẩu tối thiểu 8 ký tự là bắt buộc'
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Email không hợp lệ'
            });
        }

        const [result] = await pool.execute<ResultSetHeader>(
            `INSERT INTO vkl_nguoi_dung (
                vkl_ho_ten,
                vkl_email,
                vkl_so_dien_thoai,
                vkl_mat_khau,
                vkl_vai_tro,
                vkl_trang_thai
            ) VALUES (?, ?, ?, ?, 'customer', 'active')`,
            [
                name,
                email,
                phone,
                hashPassword(password)
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Đăng ký thành công',
            data: {
                id: result.insertId,
                name,
                email,
                phone,
                role: 'customer'
            }
        });

    } catch (e: any) {
        if (e.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Email đã được đăng ký'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Lỗi đăng ký tài khoản'
        });
    }
}

// ============================================
// LOGIN - ĐĂNG NHẬP
// ============================================

export async function login(req: Request, res: Response) {
    try {
        const email = String(
            req.body.email || ''
        ).trim().toLowerCase();

        const password = String(
            req.body.password || ''
        );

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập email và mật khẩu'
            });
        }

        const [rows] = await pool.execute<RowDataPacket[]>(
            `SELECT *
             FROM vkl_nguoi_dung
             WHERE vkl_email = ?
             LIMIT 1`,
            [email]
        );

        if (!rows.length) {
            return res.status(401).json({
                success: false,
                message: 'Email hoặc mật khẩu không đúng'
            });
        }

        const user = rows[0];

        if (user.vkl_trang_thai === 'locked') {
            return res.status(403).json({
                success: false,
                message: 'Tài khoản của bạn đã bị khóa'
            });
        }

        if (user.vkl_trang_thai !== 'active') {
            return res.status(403).json({
                success: false,
                message: 'Tài khoản chưa được kích hoạt'
            });
        }

        if (user.vkl_mat_khau === 'REPLACE_WITH_BCRYPT_HASH') {
            return res.status(401).json({
                success: false,
                message: 'Tài khoản mẫu chưa được thiết lập mật khẩu đăng nhập'
            });
        }

        if (!verifyPassword(password, user.vkl_mat_khau)) {
            return res.status(401).json({
                success: false,
                message: 'Email hoặc mật khẩu không đúng'
            });
        }

        // Nâng cấp mật khẩu SHA-256 demo sang scrypt
        // khi người dùng đăng nhập thành công.

        if (!String(user.vkl_mat_khau).startsWith('scrypt$')) {
            await pool.execute(
                `UPDATE vkl_nguoi_dung
                 SET vkl_mat_khau = ?
                 WHERE vkl_ma_nguoi_dung = ?`,
                [
                    hashPassword(password),
                    user.vkl_ma_nguoi_dung
                ]
            );
        }

        const payload = {
            userId: Number(user.vkl_ma_nguoi_dung),
            email: user.vkl_email,
            role: user.vkl_vai_tro,
            fullName: user.vkl_ho_ten
        } as const;

        const token = signAccessToken(payload);

        const {
            vkl_mat_khau,
            ...safeUser
        } = user;

        return res.json({
            success: true,
            message: 'Đăng nhập thành công',
            data: {
                user: safeUser,
                token,
                accessToken: token,
                tokenType: 'Bearer',
                expiresIn: process.env.JWT_EXPIRES_IN || '8h'
            }
        });

    } catch (e: any) {
        return res.status(500).json({
            success: false,
            message: e.message?.includes('JWT_SECRET')
                ? e.message
                : 'Lỗi đăng nhập'
        });
    }
}

// ============================================
// ME - LẤY THÔNG TIN NGƯỜI DÙNG HIỆN TẠI
// ============================================

export async function me(req: Request, res: Response) {
    const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT
            vkl_ma_nguoi_dung,
            vkl_ho_ten,
            vkl_email,
            vkl_so_dien_thoai,
            vkl_vai_tro,
            vkl_trang_thai,
            vkl_ngay_tao,
            vkl_ngay_cap_nhat
         FROM vkl_nguoi_dung
         WHERE vkl_ma_nguoi_dung = ?`,
        [req.user!.userId]
    );

    if (!rows.length) {
        return res.status(404).json({
            success: false,
            message: 'Không tìm thấy tài khoản'
        });
    }

    return res.json({
        success: true,
        data: rows[0]
    });
}
