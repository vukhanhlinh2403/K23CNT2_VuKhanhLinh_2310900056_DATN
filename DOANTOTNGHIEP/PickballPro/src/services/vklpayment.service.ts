
import { RowDataPacket } from "mysql2";
import pool from "../config/vkldatabase";

export const VklPaymentService = {
  getImplementationStatus() {
    return { ready: true, table: "vkl_thanh_toan" };
  },
  async findAll() {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT p.*, b.vkl_ma_dat_san, b.vkl_tong_thanh_toan
       FROM vkl_thanh_toan p
       JOIN vkl_lich_dat_san b ON b.vkl_ma_lich_dat = p.vkl_ma_lich_dat
       ORDER BY p.vkl_ngay_tao DESC`
    );
    return rows;
  },
  async findByBookingId(bookingId: number) {
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT * FROM vkl_thanh_toan WHERE vkl_ma_lich_dat = ? ORDER BY vkl_ngay_tao DESC",
      [bookingId]
    );
    return rows;
  },
};
