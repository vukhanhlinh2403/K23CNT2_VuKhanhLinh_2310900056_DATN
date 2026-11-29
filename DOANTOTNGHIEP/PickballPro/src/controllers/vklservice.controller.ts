import { Request, Response } from 'express';
import pool from '../config/vkldatabase';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import crypto from 'node:crypto';

const allowedUnits = ['lan', 'gio', 'bo', 'nguoi'];

export async function listServices(req: Request, res: Response) {
    const includeAll = req.query.all === 'true';
    const sql = includeAll
        ? 'SELECT * FROM vkl_dich_vu ORDER BY vkl_ma_dich_vu ASC'
        : "SELECT * FROM vkl_dich_vu WHERE vkl_trang_thai='active' ORDER BY vkl_ten_dich_vu";

    const [rows] = await pool.execute<RowDataPacket[]>(sql);

    return res.json({
        success: true,
        total: rows.length,
        data: rows
    });
}


export async function createService(req: Request, res: Response) {
    const {
        vkl_ma_dich_vu_code,
        vkl_ten_dich_vu,
        vkl_mo_ta,
        vkl_don_gia,
        vkl_don_vi
    } = req.body;

    const unit = String(vkl_don_vi || 'lan');
    if (
        !vkl_ten_dich_vu ||
        !Number.isFinite(Number(vkl_don_gia)) ||
        Number(vkl_don_gia) < 0 ||
        !allowedUnits.includes(unit)
    ) {
        return res.status(400).json({
            success: false,
            message: 'Tên dịch vụ, đơn giá (>= 0) và đơn vị (lan/gio/bo/nguoi) hợp lệ là bắt buộc'
        });
    }

    const serviceCode = String(
        vkl_ma_dich_vu_code || `DV-${crypto.randomBytes(3).toString('hex').toUpperCase()}`
    ).trim().toUpperCase();

    try {
        const [r] = await pool.execute<ResultSetHeader>(
            'INSERT INTO vkl_dich_vu (vkl_ma_dich_vu_code,vkl_ten_dich_vu,vkl_mo_ta,vkl_don_gia,vkl_don_vi) VALUES (?,?,?,?,?)',
            [
                serviceCode,
                String(vkl_ten_dich_vu).trim(),
                vkl_mo_ta || null,
                Number(vkl_don_gia),
                unit
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Thêm dịch vụ thành công',
            data: {
                id: r.insertId,
                vkl_ma_dich_vu_code: serviceCode
            }
        });
    } catch (e: any) {
        return res.status(e.code === 'ER_DUP_ENTRY' ? 409 : 400).json({
            success: false,
            message: e.code === 'ER_DUP_ENTRY'
                ? 'Mã dịch vụ đã tồn tại'
                : 'Không thể thêm dịch vụ'
        });
    }
}


export async function updateService(req: Request, res: Response) {
    const allowed = [
        'vkl_ma_dich_vu_code',
        'vkl_ten_dich_vu',
        'vkl_mo_ta',
        'vkl_don_gia',
        'vkl_don_vi',
        'vkl_trang_thai'
    ];

    if (req.body.vkl_don_vi !== undefined && !allowedUnits.includes(String(req.body.vkl_don_vi))) {
        return res.status(400).json({
            success: false,
            message: 'Đơn vị dịch vụ chỉ chấp nhận: lan, gio, bo, nguoi'
        });
    }

    const sets: string[] = [];
    const p: any[] = [];

    for (const f of allowed) {
        if (req.body[f] !== undefined) {
            sets.push(`${f}=?`);
            p.push(f === 'vkl_ma_dich_vu_code' ? String(req.body[f]).trim().toUpperCase() : req.body[f]);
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
            `UPDATE vkl_dich_vu SET ${sets.join(',')} WHERE vkl_ma_dich_vu=?`,
            p
        );

        if (!r.affectedRows) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy dịch vụ'
            });
        }

        return res.json({
            success: true,
            message: 'Cập nhật dịch vụ thành công'
        });
    } catch (e: any) {
        return res.status(e.code === 'ER_DUP_ENTRY' ? 409 : 400).json({
            success: false,
            message: e.code === 'ER_DUP_ENTRY' ? 'Mã dịch vụ đã tồn tại' : 'Không thể cập nhật dịch vụ'
        });
    }
}


export async function deleteService(req: Request, res: Response) {
    const [r] = await pool.execute<ResultSetHeader>(
        "UPDATE vkl_dich_vu SET vkl_trang_thai='inactive' WHERE vkl_ma_dich_vu=?",
        [req.params.id]
    );

    if (!r.affectedRows) {
        return res.status(404).json({
            success: false,
            message: 'Không tìm thấy dịch vụ'
        });
    }

    return res.json({
        success: true,
        message: 'Đã ngừng dịch vụ'
    });
}


export async function listConsultations(req: Request, res: Response) {
    try {
        const { status } = req.query;
        let sql = 'SELECT * FROM vkl_tu_van WHERE 1=1';
        const p: any[] = [];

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
    } catch {
        return res.status(500).json({
            success: false,
            message: 'Lỗi truy vấn danh sách tư vấn'
        });
    }
}


export async function createConsultation(req: Request, res: Response) {
    const b = req.body;
    const fullName = String(b.vkl_ho_ten || b.name || '').trim();
    const phone = String(b.vkl_so_dien_thoai || b.phone || '').trim();
    const subject = String(b.vkl_chu_de || b.subject || '').trim();
    const content = String(b.vkl_noi_dung || b.content || '').trim();

    if (!fullName || !phone || !subject || !content) {
        return res.status(400).json({
            success: false,
            message: 'Vui lòng cung cấp họ tên, số điện thoại, chủ đề và nội dung tư vấn'
        });
    }

    const requestCode = `TV-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    try {
        const [r] = await pool.execute<ResultSetHeader>(
            `INSERT INTO vkl_tu_van
             (vkl_ma_yeu_cau, vkl_ma_nguoi_dung, vkl_ho_ten, vkl_email, vkl_so_dien_thoai, vkl_chu_de, vkl_noi_dung, vkl_trang_thai)
             VALUES (?,?,?,?,?,?,?,'new')`,
            [
                requestCode,
                b.vkl_ma_nguoi_dung ?? req.user?.userId ?? null,
                fullName,
                b.vkl_email || b.email || null,
                phone,
                subject,
                content
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Gửi yêu cầu tư vấn thành công',
            data: {
                id: r.insertId,
                vkl_ma_yeu_cau: requestCode
            }
        });
    } catch {
        return res.status(500).json({
            success: false,
            message: 'Không thể gửi yêu cầu tư vấn'
        });
    }
}


export async function updateConsultation(req: Request, res: Response) {
    const allowedStatus = ['new', 'processing', 'contacted', 'completed', 'cancelled'];
    const { vkl_trang_thai, vkl_phan_hoi } = req.body;

    if (vkl_trang_thai !== undefined && !allowedStatus.includes(String(vkl_trang_thai))) {
        return res.status(400).json({
            success: false,
            message: 'Trạng thái tư vấn không hợp lệ'
        });
    }

    const sets: string[] = [];
    const p: any[] = [];

    if (vkl_trang_thai !== undefined) {
        sets.push('vkl_trang_thai=?');
        p.push(vkl_trang_thai);
    }
    if (vkl_phan_hoi !== undefined) {
        sets.push('vkl_phan_hoi=?');
        p.push(vkl_phan_hoi);
    }

    if (!sets.length) {
        return res.status(400).json({
            success: false,
            message: 'Không có dữ liệu cập nhật'
        });
    }

    p.push(req.params.id);

    const [r] = await pool.execute<ResultSetHeader>(
        `UPDATE vkl_tu_van SET ${sets.join(',')} WHERE vkl_ma_tu_van=?`,
        p
    );

    if (!r.affectedRows) {
        return res.status(404).json({
            success: false,
            message: 'Không tìm thấy yêu cầu tư vấn'
        });
    }

    return res.json({
        success: true,
        message: 'Cập nhật yêu cầu tư vấn thành công'
    });
}