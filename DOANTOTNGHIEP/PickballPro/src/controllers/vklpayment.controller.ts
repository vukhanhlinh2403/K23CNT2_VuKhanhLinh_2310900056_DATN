import { Request, Response } from 'express';
import pool from '../config/vkldatabase';
import { ResultSetHeader, RowDataPacket } from 'mysql2';


export async function listPayments(_req: Request, res: Response) {
    const [rows] = await pool.execute<RowDataPacket[]>(`
        SELECT
            p.*,
            b.vkl_ma_dat_san,
            b.vkl_tong_tien,
            b.vkl_tien_giam,
            b.vkl_tien_dich_vu,
            b.vkl_tong_thanh_toan
        FROM vkl_thanh_toan p
        JOIN vkl_lich_dat_san b
            ON b.vkl_ma_lich_dat=p.vkl_ma_lich_dat
        ORDER BY p.vkl_ngay_tao DESC
    `);

    return res.json({
        success: true,
        total: rows.length,
        data: rows
    });
}


export async function createPayment(req: Request, res: Response) {
    const bookingId = Number(req.body.vkl_ma_lich_dat);

    const rawMethod = String(req.body.vkl_phuong_thuc || 'vietqr');
    const method = rawMethod === 'online' ? 'vietqr' : rawMethod;

    if (
        !bookingId ||
        !['vietqr', 'cash', 'bank_transfer'].includes(method)
    ) {
        return res.status(400).json({
            success: false,
            message: 'Mã lịch đặt hoặc phương thức thanh toán không hợp lệ'
        });
    }

    const c = await pool.getConnection();

    try {
        await c.beginTransaction();

        const [rows] = await c.execute<RowDataPacket[]>(
            'SELECT * FROM vkl_lich_dat_san WHERE vkl_ma_lich_dat=? FOR UPDATE',
            [bookingId]
        );

        if (!rows.length) {
            await c.rollback();

            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy lịch đặt'
            });
        }

        const b = rows[0];

        if (
            req.user?.role !== 'admin' &&
            Number(b.vkl_ma_nguoi_dung) !== req.user?.userId
        ) {
            await c.rollback();

            return res.status(403).json({
                success: false,
                message: 'Không có quyền thanh toán lịch này'
            });
        }

        if (b.vkl_trang_thai === 'cancelled') {
            await c.rollback();

            return res.status(409).json({
                success: false,
                message: 'Lịch đã hủy không thể thanh toán'
            });
        }

        if (b.vkl_trang_thai_thanh_toan !== 'unpaid') {
            await c.rollback();

            return res.status(409).json({
                success: false,
                message: 'Lịch này đã được thanh toán'
            });
        }

        const payableAmount = Number(b.vkl_tong_thanh_toan ?? b.vkl_tong_tien ?? 0);
        const txCode = `PP-PAY-${Date.now()}`;

        const [r] = await c.execute<ResultSetHeader>(
            `INSERT INTO vkl_thanh_toan
             (vkl_ma_giao_dich, vkl_ma_lich_dat, vkl_phuong_thuc, vkl_so_tien, vkl_trang_thai, vkl_ma_tham_chieu_ngan_hang, vkl_noi_dung, vkl_thoi_gian_thanh_toan)
             VALUES (?,?,?,?,'paid',?,?,NOW())`,
            [
                txCode,
                bookingId,
                method,
                payableAmount,
                req.body.vkl_ma_tham_chieu_ngan_hang ?? null,
                req.body.vkl_noi_dung ?? `Thanh toan lich dat ${b.vkl_ma_dat_san}`
            ]
        );

        await c.execute(
            "UPDATE vkl_lich_dat_san SET vkl_trang_thai_thanh_toan='paid' WHERE vkl_ma_lich_dat=?",
            [bookingId]
        );

        await c.commit();

        return res.status(201).json({
            success: true,
            message: 'Ghi nhận thanh toán thành công',
            data: {
                paymentId: r.insertId,
                transactionCode: txCode,
                amount: payableAmount,
                method,
                status: 'paid'
            }
        });

    } catch {
        await c.rollback();

        return res.status(500).json({
            success: false,
            message: 'Lỗi ghi nhận thanh toán'
        });

    } finally {
        c.release();
    }
}


export async function refundPayment(req: Request, res: Response) {
    const c = await pool.getConnection();

    try {
        await c.beginTransaction();

        const [rows] = await c.execute<RowDataPacket[]>(
            'SELECT * FROM vkl_thanh_toan WHERE vkl_ma_thanh_toan=? FOR UPDATE',
            [req.params.id]
        );

        if (!rows.length) {
            await c.rollback();

            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy giao dịch'
            });
        }

        if (rows[0].vkl_trang_thai !== 'paid') {
            await c.rollback();

            return res.status(409).json({
                success: false,
                message: 'Giao dịch không ở trạng thái đã thanh toán'
            });
        }

        await c.execute(
            "UPDATE vkl_thanh_toan SET vkl_trang_thai='refunded' WHERE vkl_ma_thanh_toan=?",
            [req.params.id]
        );

        await c.execute(
            "UPDATE vkl_lich_dat_san SET vkl_trang_thai_thanh_toan='refunded' WHERE vkl_ma_lich_dat=?",
            [rows[0].vkl_ma_lich_dat]
        );

        await c.commit();

        return res.json({
            success: true,
            message: 'Đã ghi nhận hoàn tiền'
        });

    } catch {
        await c.rollback();

        return res.status(500).json({
            success: false,
            message: 'Lỗi hoàn tiền'
        });

    } finally {
        c.release();
    }
}