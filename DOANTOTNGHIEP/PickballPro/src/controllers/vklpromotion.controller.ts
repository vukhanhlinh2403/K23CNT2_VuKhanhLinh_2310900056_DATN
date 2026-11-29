import { Request, Response } from 'express';
import pool from '../config/vkldatabase';
import { ResultSetHeader, RowDataPacket } from 'mysql2';


export async function listPromotions(req: Request, res: Response) {
    const includeAll = req.query.all === 'true';
    const sql = includeAll
        ? 'SELECT * FROM vkl_khuyen_mai ORDER BY vkl_ngay_tao DESC'
        : `SELECT * FROM vkl_khuyen_mai
           WHERE vkl_trang_thai='active'
             AND CURDATE() BETWEEN vkl_ngay_bat_dau AND vkl_ngay_ket_thuc
             AND (vkl_so_luong IS NULL OR vkl_da_su_dung < vkl_so_luong)
           ORDER BY vkl_ngay_ket_thuc ASC`;

    const [rows] = await pool.execute<RowDataPacket[]>(sql);

    return res.json({
        success: true,
        total: rows.length,
        data: rows
    });
}


export async function checkPromotion(req: Request, res: Response) {
    const code = String(req.query.code || '').trim().toUpperCase();
    const amount = Number(req.query.amount || 0);

    if (!code) {
        return res.status(400).json({
            success: false,
            message: 'Vui lòng nhập mã khuyến mãi'
        });
    }

    const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT * FROM vkl_khuyen_mai
         WHERE vkl_ma_khuyen_mai_code=?
           AND vkl_trang_thai='active'
           AND CURDATE() BETWEEN vkl_ngay_bat_dau AND vkl_ngay_ket_thuc
           AND (vkl_so_luong IS NULL OR vkl_da_su_dung < vkl_so_luong)
         LIMIT 1`,
        [code]
    );

    if (!rows.length) {
        return res.status(404).json({
            success: false,
            message: 'Mã khuyến mãi không tồn tại, đã hết lượt hoặc hết hạn'
        });
    }

    const promo = rows[0];
    if (amount > 0 && amount < Number(promo.vkl_don_toi_thieu || 0)) {
        return res.status(400).json({
            success: false,
            message: `Đơn tối thiểu để áp dụng mã là ${Number(promo.vkl_don_toi_thieu).toLocaleString('vi-VN')}đ`
        });
    }

    let discount = promo.vkl_loai_giam === 'percent'
        ? Math.round((amount * Number(promo.vkl_gia_tri)) / 100 * 100) / 100
        : Number(promo.vkl_gia_tri);

    if (promo.vkl_giam_toi_da !== null && promo.vkl_giam_toi_da !== undefined) {
        discount = Math.min(discount, Number(promo.vkl_giam_toi_da));
    }
    if (amount > 0) {
        discount = Math.min(discount, amount);
    }

    return res.json({
        success: true,
        data: {
            promotion: promo,
            discount
        }
    });
}


export async function createPromotion(req: Request, res: Response) {
    const b = req.body;
    const code = String(b.vkl_ma_khuyen_mai_code || b.vkl_ma_code || '').trim().toUpperCase();
    const type = String(b.vkl_loai_giam || b.vkl_loai || '');
    const value = Number(b.vkl_gia_tri);

    if (
        !code ||
        !b.vkl_ten_khuyen_mai ||
        !['percent', 'fixed'].includes(type) ||
        !Number.isFinite(value) ||
        value <= 0 ||
        (type === 'percent' && value > 100) ||
        !b.vkl_ngay_bat_dau ||
        !b.vkl_ngay_ket_thuc ||
        new Date(b.vkl_ngay_ket_thuc) < new Date(b.vkl_ngay_bat_dau)
    ) {
        return res.status(400).json({
            success: false,
            message: 'Thông tin khuyến mãi không hợp lệ'
        });
    }

    try {
        const [r] = await pool.execute<ResultSetHeader>(
            `INSERT INTO vkl_khuyen_mai
             (vkl_ma_khuyen_mai_code, vkl_ten_khuyen_mai, vkl_mo_ta, vkl_loai_giam, vkl_gia_tri, vkl_don_toi_thieu, vkl_giam_toi_da, vkl_ngay_bat_dau, vkl_ngay_ket_thuc, vkl_so_luong)
             VALUES (?,?,?,?,?,?,?,?,?,?)`,
            [
                code,
                String(b.vkl_ten_khuyen_mai).trim(),
                b.vkl_mo_ta ?? null,
                type,
                value,
                Number(b.vkl_don_toi_thieu ?? 0),
                b.vkl_giam_toi_da !== undefined && b.vkl_giam_toi_da !== null ? Number(b.vkl_giam_toi_da) : null,
                b.vkl_ngay_bat_dau,
                b.vkl_ngay_ket_thuc,
                b.vkl_so_luong !== undefined && b.vkl_so_luong !== null ? Number(b.vkl_so_luong) : null
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Tạo khuyến mãi thành công',
            data: {
                id: r.insertId
            }
        });

    } catch (e: any) {
        return res.status(e.code === 'ER_DUP_ENTRY' ? 409 : 400).json({
            success: false,
            message: e.code === 'ER_DUP_ENTRY'
                ? 'Mã khuyến mãi đã tồn tại'
                : 'Không thể tạo khuyến mãi'
        });
    }
}


export async function updatePromotion(req: Request, res: Response) {
    const fields = [
        'vkl_ten_khuyen_mai',
        'vkl_mo_ta',
        'vkl_loai_giam',
        'vkl_gia_tri',
        'vkl_don_toi_thieu',
        'vkl_giam_toi_da',
        'vkl_ngay_bat_dau',
        'vkl_ngay_ket_thuc',
        'vkl_so_luong',
        'vkl_trang_thai'
    ];

    const sets: string[] = [];
    const p: any[] = [];

    for (const f of fields) {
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

    const [r] = await pool.execute<ResultSetHeader>(
        `UPDATE vkl_khuyen_mai SET ${sets.join(',')} WHERE vkl_ma_khuyen_mai=?`,
        p
    );

    if (!r.affectedRows) {
        return res.status(404).json({
            success: false,
            message: 'Không tìm thấy khuyến mãi'
        });
    }

    return res.json({
        success: true,
        message: 'Cập nhật khuyến mãi thành công'
    });
}


export async function deletePromotion(req: Request, res: Response) {
    const [r] = await pool.execute<ResultSetHeader>(
        "UPDATE vkl_khuyen_mai SET vkl_trang_thai='inactive' WHERE vkl_ma_khuyen_mai=?",
        [req.params.id]
    );

    if (!r.affectedRows) {
        return res.status(404).json({
            success: false,
            message: 'Không tìm thấy khuyến mãi'
        });
    }

    return res.json({
        success: true,
        message: 'Đã ngừng khuyến mãi'
    });
}