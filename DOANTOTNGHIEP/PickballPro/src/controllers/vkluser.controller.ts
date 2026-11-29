import { Request, Response } from 'express';
import pool from '../config/vkldatabase';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

export async function listUsers(req: Request, res: Response) {
    const { role, status } = req.query;

    let sql = 'SELECT vkl_ma_nguoi_dung,vkl_ho_ten,vkl_email,vkl_so_dien_thoai,vkl_vai_tro,vkl_trang_thai,vkl_ngay_tao,vkl_ngay_cap_nhat FROM vkl_nguoi_dung WHERE 1=1';

    const p: any[] = [];

    if (role) {
        sql += ' AND vkl_vai_tro=?';
        p.push(role);
    }

    if (status) {
        sql += ' AND vkl_trang_thai=?';
        p.push(status);
    }

    sql += ' ORDER BY vkl_ngay_tao DESC';

    const [rows] = await pool.execute<RowDataPacket[]>(sql, p);

    return res.json({
        success: true,
        total: rows.length,
        data: rows
    });
}

export async function changeUserStatus(req: Request, res: Response) {
    const status = req.body.vkl_trang_thai;

    if (!['active', 'inactive', 'locked'].includes(status)) {
        return res.status(400).json({
            success: false,
            message: 'Trạng thái tài khoản không hợp lệ'
        });
    }

    if (
        Number(req.params.id) === req.user?.userId &&
        status !== 'active'
    ) {
        return res.status(400).json({
            success: false,
            message: 'Không thể tự khóa hoặc ngừng tài khoản đang đăng nhập'
        });
    }

    const [r] = await pool.execute<ResultSetHeader>(
        'UPDATE vkl_nguoi_dung SET vkl_trang_thai=? WHERE vkl_ma_nguoi_dung=?',
        [status, req.params.id]
    );

    if (!r.affectedRows) {
        return res.status(404).json({
            success: false,
            message: 'Không tìm thấy người dùng'
        });
    }

    return res.json({
        success: true,
        message: 'Cập nhật tài khoản thành công'
    });
}