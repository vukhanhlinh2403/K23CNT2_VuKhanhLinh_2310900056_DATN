import { Request, Response } from 'express';
import pool from '../config/vkldatabase';
import { RowDataPacket } from 'mysql2';


export async function listInvoices(req: Request, res: Response) {
    let sql = `
        SELECT
            p.vkl_ma_thanh_toan,
            CONCAT('HD-', p.vkl_ma_giao_dich) AS vkl_so_hoa_don,
            p.vkl_ma_giao_dich,
            p.vkl_ma_lich_dat,
            p.vkl_phuong_thuc,
            p.vkl_so_tien AS vkl_tong_tien,
            p.vkl_trang_thai,
            p.vkl_thoi_gian_thanh_toan,
            p.vkl_ngay_tao,
            b.vkl_ma_dat_san,
            b.vkl_ngay_dat,
            b.vkl_tong_tien AS vkl_tien_san,
            b.vkl_tien_giam,
            b.vkl_tien_dich_vu,
            b.vkl_tong_thanh_toan,
            b.vkl_ten_nguoi_dat,
            b.vkl_sdt_nguoi_dat,
            s.vkl_ten_san,
            u.vkl_email
        FROM vkl_thanh_toan p
        JOIN vkl_lich_dat_san b
            ON b.vkl_ma_lich_dat=p.vkl_ma_lich_dat
        JOIN vkl_san s
            ON s.vkl_ma_san=b.vkl_ma_san
        LEFT JOIN vkl_nguoi_dung u
            ON u.vkl_ma_nguoi_dung=b.vkl_ma_nguoi_dung
    `;

    const p: any[] = [];

    if (req.user?.role !== 'admin') {
        sql += ' WHERE b.vkl_ma_nguoi_dung=?';
        p.push(req.user?.userId);
    }

    sql += ' ORDER BY p.vkl_ngay_tao DESC';

    const [rows] = await pool.execute<RowDataPacket[]>(sql, p);

    return res.json({
        success: true,
        total: rows.length,
        data: rows
    });
}