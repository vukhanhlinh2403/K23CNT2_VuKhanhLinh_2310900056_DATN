import { RowDataPacket, ResultSetHeader } from "mysql2";
import pool from "../config/vkldatabase";

export interface VklBooking extends RowDataPacket {
  vkl_ma_lich_dat: number;
  vkl_ma_dat_san: string;
  vkl_ma_nguoi_dung: number | null;
  vkl_ma_san: number;
  vkl_ngay_dat: string;
  vkl_gio_bat_dau: string;
  vkl_gio_ket_thuc: string;
  vkl_doi_tuong: string;
  vkl_tong_gio: number;
  vkl_gia_moi_gio: number;
  vkl_tong_tien: number;
  vkl_ma_khuyen_mai: number | null;
  vkl_tien_giam: number;
  vkl_tien_dich_vu: number;
  vkl_tong_thanh_toan: number;
  vkl_ten_nguoi_dat: string;
  vkl_sdt_nguoi_dat: string;
  vkl_ghi_chu: string | null;
  vkl_trang_thai: "pending" | "confirmed" | "completed" | "cancelled";
  vkl_trang_thai_thanh_toan: "unpaid" | "paid" | "refunded";
  vkl_ngay_tao: Date;
  vkl_ngay_cap_nhat: Date;
}

export const VklBookingModel = {
  async findAll(): Promise<VklBooking[]> {
    const [rows] = await pool.query<VklBooking[]>(
      "SELECT * FROM vkl_lich_dat_san ORDER BY vkl_ngay_dat DESC, vkl_gio_bat_dau"
    );
    return rows;
  },
  async findById(id: number): Promise<VklBooking | null> {
    const [rows] = await pool.query<VklBooking[]>(
      "SELECT * FROM vkl_lich_dat_san WHERE vkl_ma_lich_dat = ?", [id]
    );
    return rows[0] ?? null;
  },
  async findDetails(): Promise<RowDataPacket[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM vkl_view_chi_tiet_dat_san ORDER BY vkl_ngay_dat DESC"
    );
    return rows;
  },
  async findPriceBreakdown(bookingId: number): Promise<RowDataPacket[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM vkl_chi_tiet_gia_dat_san WHERE vkl_ma_lich_dat = ? ORDER BY vkl_ma_chi_tiet_gia",
      [bookingId]
    );
    return rows;
  },
  async findHistory(bookingId: number): Promise<RowDataPacket[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM vkl_lich_su_dat_san WHERE vkl_ma_lich_dat = ? ORDER BY vkl_thoi_gian ASC",
      [bookingId]
    );
    return rows;
  },
  async findServices(bookingId: number): Promise<RowDataPacket[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT c.*, d.vkl_ma_dich_vu_code, d.vkl_ten_dich_vu, d.vkl_don_vi
       FROM vkl_chi_tiet_dich_vu c
       JOIN vkl_dich_vu d ON d.vkl_ma_dich_vu = c.vkl_ma_dich_vu
       WHERE c.vkl_ma_lich_dat = ?
       ORDER BY c.vkl_ma_chi_tiet_dich_vu ASC`,
      [bookingId]
    );
    return rows;
  },
  async create(data: Record<string, unknown>): Promise<number> {
    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO vkl_lich_dat_san
       (vkl_ma_dat_san, vkl_ma_nguoi_dung, vkl_ma_san, vkl_ngay_dat,
        vkl_gio_bat_dau, vkl_gio_ket_thuc, vkl_doi_tuong, vkl_ma_khuyen_mai,
        vkl_ten_nguoi_dat, vkl_sdt_nguoi_dat, vkl_ghi_chu, vkl_trang_thai)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.vkl_ma_dat_san, data.vkl_ma_nguoi_dung ?? null, data.vkl_ma_san,
       data.vkl_ngay_dat, data.vkl_gio_bat_dau, data.vkl_gio_ket_thuc,
       data.vkl_doi_tuong ?? "Ca nhan", data.vkl_ma_khuyen_mai ?? null,
       data.vkl_ten_nguoi_dat, data.vkl_sdt_nguoi_dat, data.vkl_ghi_chu ?? null,
       data.vkl_trang_thai ?? "confirmed"]
    );
    return result.insertId;
  },
  async updateStatus(id: number, status: VklBooking["vkl_trang_thai"]): Promise<boolean> {
    const [result] = await pool.query<ResultSetHeader>(
      "UPDATE vkl_lich_dat_san SET vkl_trang_thai = ? WHERE vkl_ma_lich_dat = ?", [status, id]
    );
    return result.affectedRows > 0;
  },
};
