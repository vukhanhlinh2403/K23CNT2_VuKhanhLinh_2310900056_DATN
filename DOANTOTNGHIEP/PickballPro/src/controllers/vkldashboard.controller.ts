import { Request, Response } from 'express';
import pool from '../config/vkldatabase';
import { RowDataPacket } from 'mysql2';


export async function overview(_req: Request, res: Response) {
    try {
        const [[summary]]: any = await pool.query(`
            SELECT
                (SELECT COUNT(*) FROM vkl_nguoi_dung WHERE vkl_vai_tro='customer') AS totalCustomers,
                (SELECT COUNT(*) FROM vkl_san WHERE vkl_trang_thai='available') AS availableCourts,
                (SELECT COUNT(*) FROM vkl_bao_tri_san WHERE vkl_trang_thai IN ('scheduled','in_progress')) AS activeMaintenance,
                (SELECT COUNT(*) FROM vkl_lich_dat_san) AS totalBookings,
                (SELECT COUNT(*) FROM vkl_lich_dat_san WHERE vkl_trang_thai='confirmed') AS confirmedBookings,
                (SELECT COUNT(*) FROM vkl_lich_dat_san WHERE vkl_trang_thai='cancelled') AS cancelledBookings,
                (SELECT COUNT(*) FROM vkl_khuyen_mai WHERE vkl_trang_thai='active') AS activePromotions,
                (SELECT COUNT(*) FROM vkl_tu_van WHERE vkl_trang_thai='new') AS newConsultations,
                (SELECT COALESCE(SUM(vkl_so_tien),0) FROM vkl_thanh_toan WHERE vkl_trang_thai='paid') AS revenue
        `);

        const [monthly] = await pool.query<RowDataPacket[]>(`
            SELECT
                DATE_FORMAT(vkl_ngay_tao,'%Y-%m') AS month,
                SUM(vkl_so_tien) AS revenue,
                COUNT(*) AS transactions
            FROM vkl_thanh_toan
            WHERE
                vkl_trang_thai='paid'
                AND vkl_ngay_tao>=DATE_SUB(CURDATE(),INTERVAL 12 MONTH)
            GROUP BY DATE_FORMAT(vkl_ngay_tao,'%Y-%m')
            ORDER BY month
        `);

        const [popular] = await pool.query<RowDataPacket[]>(`
            SELECT
                s.vkl_ma_san,
                s.vkl_so_san,
                s.vkl_ten_san,
                COUNT(b.vkl_ma_lich_dat) AS bookings,
                COALESCE(SUM(b.vkl_tong_thanh_toan), 0) AS bookingRevenue
            FROM vkl_san s
            LEFT JOIN vkl_lich_dat_san b
                ON b.vkl_ma_san=s.vkl_ma_san
                AND b.vkl_trang_thai<>'cancelled'
            GROUP BY s.vkl_ma_san, s.vkl_so_san, s.vkl_ten_san
            ORDER BY bookings DESC, s.vkl_so_san ASC
            LIMIT 5
        `);

        return res.json({
            success: true,
            data: {
                summary,
                monthlyRevenue: monthly,
                popularCourts: popular
            }
        });

    } catch {
        return res.status(500).json({
            success: false,
            message: 'Không thể tải thống kê'
        });
    }
}