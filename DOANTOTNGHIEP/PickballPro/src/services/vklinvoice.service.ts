
import { RowDataPacket } from "mysql2";
import pool from "../config/vkldatabase";

export const VklInvoiceService = {
  getImplementationStatus() {
    return { ready: true, source: "vkl_thanh_toan + vkl_lich_dat_san" };
  },
  async findByUser(userId?: number) {
    const baseSql = `
      SELECT
        p.vkl_ma_thanh_toan,
        p.vkl_ma_lich_dat,
        CONCAT('HD-', p.vkl_ma_giao_dich) AS vkl_so_hoa_don,
        p.vkl_ma_giao_dich,
        p.vkl_phuong_thuc,
        p.vkl_so_tien AS vkl_tong_tien,
        p.vkl_trang_thai,
        p.vkl_thoi_gian_thanh_toan,
        p.vkl_ngay_tao AS vkl_ngay_phat_hanh,
        b.vkl_ma_dat_san,
        b.vkl_ngay_dat,
        b.vkl_tong_tien AS vkl_tien_san,
        b.vkl_tien_giam,
        b.vkl_tien_dich_vu,
        s.vkl_ten_san
      FROM vkl_thanh_toan p
      JOIN vkl_lich_dat_san b ON b.vkl_ma_lich_dat = p.vkl_ma_lich_dat
      JOIN vkl_san s ON s.vkl_ma_san = b.vkl_ma_san
    `;
    if (userId) {
      const [rows] = await pool.execute<RowDataPacket[]>(
        `${baseSql} WHERE b.vkl_ma_nguoi_dung = ? ORDER BY p.vkl_ngay_tao DESC`,
        [userId]
      );
      return rows;
    }
    const [rows] = await pool.execute<RowDataPacket[]>(
      `${baseSql} ORDER BY p.vkl_ngay_tao DESC`
    );
    return rows;
  },
};
