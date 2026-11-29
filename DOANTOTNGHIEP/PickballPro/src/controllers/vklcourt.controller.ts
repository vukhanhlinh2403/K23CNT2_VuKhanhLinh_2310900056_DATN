import { Request, Response } from 'express';
import pool from '../config/vkldatabase';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

const fields = [
    'vkl_so_san',
    'vkl_ten_san',
    'vkl_dia_chi',
    'vkl_mo_ta',
    'vkl_loai_san',
    'vkl_trang_thai'
];


export async function getAllCourts(req: Request, res: Response) {
    try {
        const { status, type } = req.query;

        let sql = 'SELECT * FROM vkl_san WHERE 1=1';
        const p: any[] = [];

        if (status) {
            sql += ' AND vkl_trang_thai=?';
            p.push(status);
        }

        if (type) {
            sql += ' AND vkl_loai_san=?';
            p.push(type);
        }

        sql += ' ORDER BY vkl_so_san';

        const [rows] = await pool.execute<RowDataPacket[]>(sql, p);
        const [pricing] = await pool.query<RowDataPacket[]>(
            "SELECT * FROM vkl_bang_gia ORDER BY FIELD(vkl_loai_ngay,'weekday','weekend'), vkl_gio_bat_dau"
        );

        return res.json({
            success: true,
            total: rows.length,
            data: rows,
            pricing
        });

    } catch {
        return res.status(500).json({
            success: false,
            message: 'Lỗi truy vấn danh sách sân'
        });
    }
}


export async function getCourtById(req: Request, res: Response) {
    const [rows] = await pool.execute<RowDataPacket[]>(
        'SELECT * FROM vkl_san WHERE vkl_ma_san=?',
        [req.params.id]
    );

    if (!rows.length) {
        return res.status(404).json({
            success: false,
            message: 'Không tìm thấy sân'
        });
    }

    const [pricing] = await pool.query<RowDataPacket[]>(
        "SELECT * FROM vkl_bang_gia ORDER BY FIELD(vkl_loai_ngay,'weekday','weekend'), vkl_gio_bat_dau"
    );

    const [maintenance] = await pool.execute<RowDataPacket[]>(
        "SELECT * FROM vkl_bao_tri_san WHERE vkl_ma_san=? AND vkl_trang_thai IN ('scheduled','in_progress') ORDER BY vkl_thoi_gian_bat_dau ASC",
        [req.params.id]
    );

    return res.json({
        success: true,
        data: {
            ...rows[0],
            pricing,
            maintenance
        }
    });
}


export async function createCourt(req: Request, res: Response) {
    const b = req.body;

    if (
        !b.vkl_so_san ||
        !b.vkl_ten_san ||
        !b.vkl_dia_chi ||
        (b.vkl_loai_san && !['indoor', 'outdoor'].includes(b.vkl_loai_san)) ||
        (b.vkl_trang_thai && !['available', 'maintenance', 'inactive'].includes(b.vkl_trang_thai))
    ) {
        return res.status(400).json({
            success: false,
            message: 'Thiếu hoặc sai thông tin sân'
        });
    }

    try {
        const [r] = await pool.execute<ResultSetHeader>(
            `INSERT INTO vkl_san (${fields.join(',')}) VALUES (?,?,?,?,?,?)`,
            fields.map(f =>
                b[f] ?? (
                    f === 'vkl_trang_thai'
                        ? 'available'
                        : f === 'vkl_loai_san'
                            ? 'indoor'
                            : f === 'vkl_mo_ta'
                                ? null
                                : ''
                )
            )
        );

        return res.status(201).json({
            success: true,
            message: 'Thêm sân thành công',
            data: {
                id: r.insertId
            }
        });

    } catch (e: any) {
        return res.status(e.code === 'ER_DUP_ENTRY' ? 409 : 400).json({
            success: false,
            message: e.code === 'ER_DUP_ENTRY'
                ? 'Số sân đã tồn tại'
                : 'Không thể thêm sân'
        });
    }
}


export async function updateCourt(req: Request, res: Response) {
    const sets: string[] = [];
    const vals: any[] = [];

    for (const f of fields) {
        if (req.body[f] !== undefined) {
            sets.push(`${f}=?`);
            vals.push(req.body[f]);
        }
    }

    if (!sets.length) {
        return res.status(400).json({
            success: false,
            message: 'Không có dữ liệu cập nhật'
        });
    }

    vals.push(req.params.id);

    const [r] = await pool.execute<ResultSetHeader>(
        `UPDATE vkl_san SET ${sets.join(',')} WHERE vkl_ma_san=?`,
        vals
    );

    if (!r.affectedRows) {
        return res.status(404).json({
            success: false,
            message: 'Không tìm thấy sân'
        });
    }

    return res.json({
        success: true,
        message: 'Cập nhật sân thành công'
    });
}


export async function deleteCourt(req: Request, res: Response) {
    try {
        const [r] = await pool.execute<ResultSetHeader>(
            "UPDATE vkl_san SET vkl_trang_thai='inactive' WHERE vkl_ma_san=?",
            [req.params.id]
        );

        if (!r.affectedRows) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy sân'
            });
        }

        return res.json({
            success: true,
            message: 'Đã ngừng hoạt động sân (không xóa lịch sử đặt)'
        });

    } catch {
        return res.status(500).json({
            success: false,
            message: 'Không thể ngừng sân'
        });
    }
}


export async function getPricing(_req: Request, res: Response) {
    try {
        const [rows] = await pool.query<RowDataPacket[]>(
            "SELECT * FROM vkl_bang_gia ORDER BY FIELD(vkl_loai_ngay,'weekday','weekend'), vkl_gio_bat_dau"
        );

        return res.json({
            success: true,
            total: rows.length,
            data: rows
        });
    } catch {
        return res.status(500).json({
            success: false,
            message: 'Lỗi truy vấn bảng giá sân'
        });
    }
}


export async function updatePricing(req: Request, res: Response) {
    const price = Number(req.body.vkl_gia_moi_gio);

    if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({
            success: false,
            message: 'Giá mỗi giờ không hợp lệ'
        });
    }

    const [r] = await pool.execute<ResultSetHeader>(
        'UPDATE vkl_bang_gia SET vkl_gia_moi_gio=? WHERE vkl_ma_bang_gia=?',
        [price, req.params.id]
    );

    if (!r.affectedRows) {
        return res.status(404).json({
            success: false,
            message: 'Không tìm thấy cấu hình bảng giá'
        });
    }

    return res.json({
        success: true,
        message: 'Cập nhật bảng giá thành công'
    });
}


export async function listMaintenance(req: Request, res: Response) {
    try {
        const { courtId, status } = req.query;
        let sql = `
            SELECT m.*, s.vkl_so_san, s.vkl_ten_san
            FROM vkl_bao_tri_san m
            JOIN vkl_san s ON s.vkl_ma_san = m.vkl_ma_san
            WHERE 1=1
        `;
        const p: any[] = [];

        if (courtId) {
            sql += ' AND m.vkl_ma_san=?';
            p.push(courtId);
        }
        if (status) {
            sql += ' AND m.vkl_trang_thai=?';
            p.push(status);
        }

        sql += ' ORDER BY m.vkl_thoi_gian_bat_dau DESC';

        const [rows] = await pool.execute<RowDataPacket[]>(sql, p);

        return res.json({
            success: true,
            total: rows.length,
            data: rows
        });
    } catch {
        return res.status(500).json({
            success: false,
            message: 'Lỗi truy vấn lịch bảo trì sân'
        });
    }
}


export async function createMaintenance(req: Request, res: Response) {
    const b = req.body;
    const courtId = Number(b.vkl_ma_san);

    if (!courtId || !b.vkl_tieu_de || !b.vkl_thoi_gian_bat_dau || !b.vkl_thoi_gian_ket_thuc) {
        return res.status(400).json({
            success: false,
            message: 'Vui lòng cung cấp mã sân, tiêu đề và thời gian bảo trì'
        });
    }

    try {
        const [r] = await pool.execute<ResultSetHeader>(
            `INSERT INTO vkl_bao_tri_san
             (vkl_ma_san, vkl_tieu_de, vkl_noi_dung, vkl_thoi_gian_bat_dau, vkl_thoi_gian_ket_thuc, vkl_trang_thai, vkl_nguoi_tao)
             VALUES (?,?,?,?,?,?,?)`,
            [
                courtId,
                String(b.vkl_tieu_de).trim(),
                b.vkl_noi_dung ?? null,
                b.vkl_thoi_gian_bat_dau,
                b.vkl_thoi_gian_ket_thuc,
                b.vkl_trang_thai || 'scheduled',
                req.user?.userId ?? null
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Tạo lịch bảo trì thành công',
            data: { id: r.insertId }
        });
    } catch (e: any) {
        return res.status(e.sqlState === '45000' ? 409 : 400).json({
            success: false,
            message: e.sqlMessage || 'Không thể tạo lịch bảo trì'
        });
    }
}


export async function updateMaintenance(req: Request, res: Response) {
    const allowed = [
        'vkl_tieu_de',
        'vkl_noi_dung',
        'vkl_thoi_gian_bat_dau',
        'vkl_thoi_gian_ket_thuc',
        'vkl_trang_thai'
    ];
    const sets: string[] = [];
    const p: any[] = [];

    for (const f of allowed) {
        if (req.body[f] !== undefined) {
            sets.push(`${f}=?`);
            p.push(req.body[f]);
        }
    }

    if (!sets.length) {
        return res.status(400).json({
            success: false,
            message: 'Không có dữ liệu cập nhật'
        });
    }

    p.push(req.params.id);

    try {
        const [r] = await pool.execute<ResultSetHeader>(
            `UPDATE vkl_bao_tri_san SET ${sets.join(',')} WHERE vkl_ma_bao_tri=?`,
            p
        );

        if (!r.affectedRows) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy lịch bảo trì'
            });
        }

        return res.json({
            success: true,
            message: 'Cập nhật lịch bảo trì thành công'
        });
    } catch (e: any) {
        return res.status(e.sqlState === '45000' ? 409 : 400).json({
            success: false,
            message: e.sqlMessage || 'Không thể cập nhật lịch bảo trì'
        });
    }
}