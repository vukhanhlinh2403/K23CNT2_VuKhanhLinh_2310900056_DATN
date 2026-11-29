import { Request, Response } from 'express';
import pool from '../config/vkldatabase';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import crypto from 'node:crypto';

const normalizeTime = (value: string): string =>
    value.length === 5 ? `${value}:00` : value;

export async function createBooking(req: Request, res: Response) {
    const b = req.body;
    const courtId = Number(b.vkl_ma_san);

    const date = String(b.vkl_ngay_dat || '');
    const startRaw = String(b.vkl_gio_bat_dau || '');
    const endRaw = String(b.vkl_gio_ket_thuc || '');

    const name = String(b.vkl_ten_nguoi_dat || req.user?.fullName || '').trim();
    const phone = String(b.vkl_sdt_nguoi_dat || '').trim();

    if (
        !Number.isInteger(courtId) ||
        courtId < 1 ||
        !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date) ||
        !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(startRaw) ||
        !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(endRaw) ||
        !name ||
        !phone
    ) {
        return res.status(400).json({
            success: false,
            message: 'Thông tin đặt sân không hợp lệ hoặc còn thiếu'
        });
    }

    const start = normalizeTime(startRaw);
    const end = normalizeTime(endRaw);

    if (end <= start) {
        return res.status(400).json({
            success: false,
            message: 'Giờ kết thúc phải sau giờ bắt đầu'
        });
    }

    if (start < '06:00:00' || end > '22:00:00') {
        return res.status(400).json({
            success: false,
            message: 'Giờ đặt phải nằm trong khoảng 06:00 - 22:00'
        });
    }

    const conn = await pool.getConnection();

    try {
        await conn.beginTransaction();

        const [clock] = await conn.query<RowDataPacket[]>(
            "SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today, TIME_FORMAT(CURTIME(), '%H:%i:%s') AS nowTime"
        );

        if (
            date < String(clock[0].today) ||
            (date === String(clock[0].today) && start <= String(clock[0].nowTime))
        ) {
            await conn.rollback();

            return res.status(400).json({
                success: false,
                message: 'Không thể đặt sân trong thời gian đã qua'
            });
        }

        const [courts] = await conn.execute<RowDataPacket[]>(
            "SELECT * FROM vkl_san WHERE vkl_ma_san=? AND vkl_trang_thai='available' FOR UPDATE",
            [courtId]
        );

        if (!courts.length) {
            await conn.rollback();

            return res.status(404).json({
                success: false,
                message: 'Sân không tồn tại hoặc không khả dụng'
            });
        }

        const [overlap] = await conn.execute<RowDataPacket[]>(
            "SELECT vkl_ma_lich_dat FROM vkl_lich_dat_san WHERE vkl_ma_san=? AND vkl_ngay_dat=? AND vkl_trang_thai IN ('pending','confirmed') AND ? < vkl_gio_ket_thuc AND ? > vkl_gio_bat_dau FOR UPDATE",
            [courtId, date, start, end]
        );

        if (overlap.length) {
            await conn.rollback();

            return res.status(409).json({
                success: false,
                message: 'Khung giờ này đã có người đặt'
            });
        }

        const [maintenance] = await conn.execute<RowDataPacket[]>(
            "SELECT vkl_ma_bao_tri FROM vkl_bao_tri_san WHERE vkl_ma_san=? AND vkl_trang_thai IN ('scheduled','in_progress') AND TIMESTAMP(?,?) < vkl_thoi_gian_ket_thuc AND TIMESTAMP(?,?) > vkl_thoi_gian_bat_dau FOR UPDATE",
            [courtId, date, start, date, end]
        );

        if (maintenance.length) {
            await conn.rollback();

            return res.status(409).json({
                success: false,
                message: 'Sân đang trong thời gian bảo trì'
            });
        }

        let promoId: number | null = b.vkl_ma_khuyen_mai ? Number(b.vkl_ma_khuyen_mai) : null;
        if (!promoId && b.vkl_ma_khuyen_mai_code) {
            const [promos] = await conn.execute<RowDataPacket[]>(
                'SELECT vkl_ma_khuyen_mai FROM vkl_khuyen_mai WHERE vkl_ma_khuyen_mai_code=? LIMIT 1',
                [String(b.vkl_ma_khuyen_mai_code).trim().toUpperCase()]
            );
            if (!promos.length) {
                await conn.rollback();
                return res.status(400).json({
                    success: false,
                    message: 'Mã khuyến mãi không tồn tại'
                });
            }
            promoId = Number(promos[0].vkl_ma_khuyen_mai);
        }

        const code = `PP-${date.replaceAll('-', '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

        // Trigger vkl_trg_dat_san_them & vkl_trg_dat_san_sau_them sẽ tự tính giá theo vkl_bang_gia,
        // áp dụng khuyến mãi, tạo vkl_chi_tiet_gia_dat_san và ghi nhận vkl_lich_su_dat_san.
        const [r] = await conn.execute<ResultSetHeader>(
            `INSERT INTO vkl_lich_dat_san (
                vkl_ma_dat_san,
                vkl_ma_nguoi_dung,
                vkl_ma_san,
                vkl_ngay_dat,
                vkl_gio_bat_dau,
                vkl_gio_ket_thuc,
                vkl_doi_tuong,
                vkl_ma_khuyen_mai,
                vkl_ten_nguoi_dat,
                vkl_sdt_nguoi_dat,
                vkl_ghi_chu,
                vkl_trang_thai,
                vkl_trang_thai_thanh_toan
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,'confirmed','unpaid')`,
            [
                code,
                req.user?.userId ?? null,
                courtId,
                date,
                start,
                end,
                b.vkl_doi_tuong || 'Ca nhan',
                promoId,
                name,
                phone,
                b.vkl_ghi_chu || null
            ]
        );

        const bookingId = r.insertId;

        if (Array.isArray(b.services) && b.services.length > 0) {
            for (const item of b.services) {
                const serviceId = Number(item.vkl_ma_dich_vu);
                const quantity = Number(item.vkl_so_luong ?? 1);
                if (!Number.isInteger(serviceId) || serviceId < 1 || !Number.isFinite(quantity) || quantity <= 0) {
                    await conn.rollback();
                    return res.status(400).json({
                        success: false,
                        message: 'Danh sách dịch vụ đi kèm không hợp lệ'
                    });
                }
                await conn.execute(
                    `INSERT INTO vkl_chi_tiet_dich_vu
                     (vkl_ma_lich_dat, vkl_ma_dich_vu, vkl_so_luong, vkl_don_gia, vkl_thanh_tien, vkl_ghi_chu)
                     VALUES (?,?,?,0,0,?)`,
                    [bookingId, serviceId, quantity, item.vkl_ghi_chu || null]
                );
            }

            const [svcSum] = await conn.execute<RowDataPacket[]>(
                'SELECT COALESCE(SUM(vkl_thanh_tien), 0) AS totalService FROM vkl_chi_tiet_dich_vu WHERE vkl_ma_lich_dat=?',
                [bookingId]
            );

            await conn.execute(
                'UPDATE vkl_lich_dat_san SET vkl_tien_dich_vu=? WHERE vkl_ma_lich_dat=?',
                [Number(svcSum[0]?.totalService || 0), bookingId]
            );
        }

        const [createdRows] = await conn.execute<RowDataPacket[]>(
            'SELECT * FROM vkl_view_chi_tiet_dat_san WHERE vkl_ma_lich_dat=?',
            [bookingId]
        );
        const [priceBreakdown] = await conn.execute<RowDataPacket[]>(
            'SELECT * FROM vkl_chi_tiet_gia_dat_san WHERE vkl_ma_lich_dat=? ORDER BY vkl_ma_chi_tiet_gia',
            [bookingId]
        );
        const [services] = await conn.execute<RowDataPacket[]>(
            `SELECT c.*, d.vkl_ma_dich_vu_code, d.vkl_ten_dich_vu, d.vkl_don_vi
             FROM vkl_chi_tiet_dich_vu c
             JOIN vkl_dich_vu d ON d.vkl_ma_dich_vu = c.vkl_ma_dich_vu
             WHERE c.vkl_ma_lich_dat=?`,
            [bookingId]
        );

        await conn.commit();

        return res.status(201).json({
            success: true,
            message: 'Đặt sân thành công',
            data: {
                ...createdRows[0],
                priceBreakdown,
                services
            }
        });

    } catch (e: any) {
        await conn.rollback();

        const status = e.sqlState === '45000'
            ? (String(e.sqlMessage || '').includes('trung') || String(e.sqlMessage || '').includes('da co nguoi dat') || String(e.sqlMessage || '').includes('bao tri') ? 409 : 400)
            : 500;

        return res.status(status).json({
            success: false,
            message: e.sqlMessage || 'Lỗi khi tạo lịch đặt sân'
        });

    } finally {
        conn.release();
    }
}


export async function getAllBookings(req: Request, res: Response) {
    try {
        const { date, courtId, status } = req.query;

        let sql = `
            SELECT
                l.*,
                s.vkl_ten_san,
                s.vkl_so_san,
                s.vkl_dia_chi,
                u.vkl_email AS vkl_email_nguoi_dat,
                km.vkl_ma_khuyen_mai_code
            FROM vkl_lich_dat_san l
            JOIN vkl_san s ON s.vkl_ma_san = l.vkl_ma_san
            LEFT JOIN vkl_nguoi_dung u ON u.vkl_ma_nguoi_dung = l.vkl_ma_nguoi_dung
            LEFT JOIN vkl_khuyen_mai km ON km.vkl_ma_khuyen_mai = l.vkl_ma_khuyen_mai
            WHERE 1=1
        `;

        const p: any[] = [];

        if (req.user?.role !== 'admin') {
            sql += ' AND l.vkl_ma_nguoi_dung=?';
            p.push(req.user?.userId);
        }

        if (date) {
            sql += ' AND l.vkl_ngay_dat=?';
            p.push(date);
        }

        if (courtId) {
            sql += ' AND l.vkl_ma_san=?';
            p.push(courtId);
        }

        if (status) {
            sql += ' AND l.vkl_trang_thai=?';
            p.push(status);
        }

        sql += ' ORDER BY l.vkl_ngay_dat DESC, l.vkl_gio_bat_dau';

        const [rows] = await pool.execute<RowDataPacket[]>(sql, p);

        return res.json({
            success: true,
            total: rows.length,
            data: rows
        });

    } catch {
        return res.status(500).json({
            success: false,
            message: 'Lỗi truy vấn lịch đặt'
        });
    }
}


export async function getBookingById(req: Request, res: Response) {
    const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT l.*, s.vkl_ten_san, s.vkl_so_san, s.vkl_dia_chi, km.vkl_ma_khuyen_mai_code
         FROM vkl_lich_dat_san l
         JOIN vkl_san s ON s.vkl_ma_san=l.vkl_ma_san
         LEFT JOIN vkl_khuyen_mai km ON km.vkl_ma_khuyen_mai=l.vkl_ma_khuyen_mai
         WHERE l.vkl_ma_lich_dat=?`,
        [req.params.id]
    );

    if (!rows.length) {
        return res.status(404).json({
            success: false,
            message: 'Không tìm thấy lịch đặt'
        });
    }

    if (
        req.user?.role !== 'admin' &&
        Number(rows[0].vkl_ma_nguoi_dung) !== req.user?.userId
    ) {
        return res.status(403).json({
            success: false,
            message: 'Không có quyền xem lịch đặt này'
        });
    }

    const [priceBreakdown] = await pool.execute<RowDataPacket[]>(
        'SELECT * FROM vkl_chi_tiet_gia_dat_san WHERE vkl_ma_lich_dat=? ORDER BY vkl_ma_chi_tiet_gia',
        [req.params.id]
    );

    const [services] = await pool.execute<RowDataPacket[]>(
        `SELECT c.*, d.vkl_ma_dich_vu_code, d.vkl_ten_dich_vu, d.vkl_don_vi
         FROM vkl_chi_tiet_dich_vu c
         JOIN vkl_dich_vu d ON d.vkl_ma_dich_vu = c.vkl_ma_dich_vu
         WHERE c.vkl_ma_lich_dat=?
         ORDER BY c.vkl_ma_chi_tiet_dich_vu ASC`,
        [req.params.id]
    );

    const [history] = await pool.execute<RowDataPacket[]>(
        'SELECT * FROM vkl_lich_su_dat_san WHERE vkl_ma_lich_dat=? ORDER BY vkl_thoi_gian ASC',
        [req.params.id]
    );

    return res.json({
        success: true,
        data: {
            booking: rows[0],
            priceBreakdown,
            services,
            history
        }
    });
}


export async function checkCourtSlots(req: Request, res: Response) {
    const courtId = Number(req.query.courtId);
    const date = String(req.query.date || '');

    if (
        !courtId ||
        !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)
    ) {
        return res.status(400).json({
            success: false,
            message: 'courtId và date (YYYY-MM-DD) là bắt buộc'
        });
    }

    const [rows] = await pool.execute<RowDataPacket[]>(
        "SELECT vkl_gio_bat_dau,vkl_gio_ket_thuc,vkl_trang_thai FROM vkl_lich_dat_san WHERE vkl_ma_san=? AND vkl_ngay_dat=? AND vkl_trang_thai IN ('pending','confirmed') ORDER BY vkl_gio_bat_dau",
        [courtId, date]
    );

    const [maintenanceSlots] = await pool.execute<RowDataPacket[]>(
        "SELECT vkl_ma_bao_tri, vkl_tieu_de, vkl_thoi_gian_bat_dau, vkl_thoi_gian_ket_thuc, vkl_trang_thai FROM vkl_bao_tri_san WHERE vkl_ma_san=? AND vkl_trang_thai IN ('scheduled','in_progress') AND DATE(vkl_thoi_gian_bat_dau) <= ? AND DATE(vkl_thoi_gian_ket_thuc) >= ?",
        [courtId, date, date]
    );

    return res.json({
        success: true,
        bookedSlots: rows,
        maintenanceSlots
    });
}


export async function updateBookingStatus(req: Request, res: Response) {
    const status = req.body.vkl_trang_thai;

    const allowed = [
        'pending',
        'confirmed',
        'completed',
        'cancelled'
    ];

    if (!allowed.includes(status)) {
        return res.status(400).json({
            success: false,
            message: 'Trạng thái đặt sân không hợp lệ'
        });
    }

    try {
        const [r] = await pool.execute<ResultSetHeader>(
            'UPDATE vkl_lich_dat_san SET vkl_trang_thai=? WHERE vkl_ma_lich_dat=?',
            [status, req.params.id]
        );

        if (!r.affectedRows) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy lịch đặt'
            });
        }

        return res.json({
            success: true,
            message: 'Cập nhật trạng thái đặt sân thành công'
        });
    } catch (e: any) {
        return res.status(e.sqlState === '45000' ? 409 : 500).json({
            success: false,
            message: e.sqlMessage || 'Không thể cập nhật trạng thái đặt sân'
        });
    }
}


export async function cancelMyBooking(req: Request, res: Response) {
    try {
        const [r] = await pool.execute<ResultSetHeader>(
            "UPDATE vkl_lich_dat_san SET vkl_trang_thai='cancelled' WHERE vkl_ma_lich_dat=? AND vkl_ma_nguoi_dung=? AND vkl_trang_thai IN ('pending','confirmed') AND vkl_trang_thai_thanh_toan<>'paid'",
            [req.params.id, req.user!.userId]
        );

        if (!r.affectedRows) {
            return res.status(409).json({
                success: false,
                message: 'Không thể hủy lịch này (không tồn tại, không thuộc tài khoản hoặc đã thanh toán/hoàn tất)'
            });
        }

        return res.json({
            success: true,
            message: 'Đã hủy lịch đặt'
        });
    } catch (e: any) {
        return res.status(e.sqlState === '45000' ? 409 : 500).json({
            success: false,
            message: e.sqlMessage || 'Lỗi khi hủy lịch đặt'
        });
    }
}


export async function addBookingService(req: Request, res: Response) {
    const bookingId = Number(req.params.id);
    const serviceId = Number(req.body.vkl_ma_dich_vu);
    const quantity = Number(req.body.vkl_so_luong ?? 1);

    if (!bookingId || !serviceId || !Number.isFinite(quantity) || quantity <= 0) {
        return res.status(400).json({
            success: false,
            message: 'Thông tin dịch vụ thêm không hợp lệ'
        });
    }

    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        const [bookings] = await conn.execute<RowDataPacket[]>(
            'SELECT vkl_ma_lich_dat, vkl_ma_nguoi_dung, vkl_trang_thai FROM vkl_lich_dat_san WHERE vkl_ma_lich_dat=? FOR UPDATE',
            [bookingId]
        );

        if (!bookings.length) {
            await conn.rollback();
            return res.status(404).json({ success: false, message: 'Không tìm thấy lịch đặt' });
        }

        if (req.user?.role !== 'admin' && Number(bookings[0].vkl_ma_nguoi_dung) !== req.user?.userId) {
            await conn.rollback();
            return res.status(403).json({ success: false, message: 'Không có quyền cập nhật dịch vụ cho lịch này' });
        }

        if (bookings[0].vkl_trang_thai === 'cancelled') {
            await conn.rollback();
            return res.status(409).json({ success: false, message: 'Không thể thêm dịch vụ vào lịch đã hủy' });
        }

        const [r] = await conn.execute<ResultSetHeader>(
            `INSERT INTO vkl_chi_tiet_dich_vu
             (vkl_ma_lich_dat, vkl_ma_dich_vu, vkl_so_luong, vkl_don_gia, vkl_thanh_tien, vkl_ghi_chu)
             VALUES (?,?,?,0,0,?)`,
            [bookingId, serviceId, quantity, req.body.vkl_ghi_chu ?? null]
        );

        const [sumRows] = await conn.execute<RowDataPacket[]>(
            'SELECT COALESCE(SUM(vkl_thanh_tien), 0) AS totalService FROM vkl_chi_tiet_dich_vu WHERE vkl_ma_lich_dat=?',
            [bookingId]
        );

        await conn.execute(
            'UPDATE vkl_lich_dat_san SET vkl_tien_dich_vu=? WHERE vkl_ma_lich_dat=?',
            [Number(sumRows[0]?.totalService || 0), bookingId]
        );

        await conn.commit();

        return res.status(201).json({
            success: true,
            message: 'Đã thêm dịch vụ vào lịch đặt',
            data: { id: r.insertId }
        });
    } catch (e: any) {
        await conn.rollback();
        return res.status(e.sqlState === '45000' ? 400 : 500).json({
            success: false,
            message: e.sqlMessage || 'Không thể thêm dịch vụ'
        });
    } finally {
        conn.release();
    }
}


export async function removeBookingService(req: Request, res: Response) {
    const bookingId = Number(req.params.id);
    const detailId = Number(req.params.detailId);

    const [bookings] = await pool.execute<RowDataPacket[]>(
        'SELECT vkl_ma_nguoi_dung FROM vkl_lich_dat_san WHERE vkl_ma_lich_dat=?',
        [bookingId]
    );
    if (!bookings.length) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy lịch đặt' });
    }
    if (req.user?.role !== 'admin' && Number(bookings[0].vkl_ma_nguoi_dung) !== req.user?.userId) {
        return res.status(403).json({ success: false, message: 'Không có quyền xóa dịch vụ của lịch này' });
    }

    // Trigger vkl_trg_ctdv_xoa sẽ tự động cập nhật lại vkl_tien_dich_vu và vkl_tong_thanh_toan
    const [r] = await pool.execute<ResultSetHeader>(
        'DELETE FROM vkl_chi_tiet_dich_vu WHERE vkl_ma_chi_tiet_dich_vu=? AND vkl_ma_lich_dat=?',
        [detailId, bookingId]
    );

    if (!r.affectedRows) {
        return res.status(404).json({
            success: false,
            message: 'Không tìm thấy chi tiết dịch vụ'
        });
    }

    return res.json({
        success: true,
        message: 'Đã xóa dịch vụ khỏi lịch đặt'
    });
}