import { RowDataPacket } from "mysql2";
import pool from "../config/vkldatabase";

export const VklDashboardService = {
  async getSummary() {
    const [users] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS total FROM vkl_nguoi_dung"
    );
    const [courts] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS total, SUM(vkl_trang_thai = 'available') AS available FROM vkl_san"
    );
    const [bookings] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total,
       SUM(vkl_trang_thai = 'pending') AS pending,
       SUM(vkl_trang_thai = 'confirmed') AS confirmed,
       SUM(vkl_trang_thai = 'completed') AS completed,
       SUM(vkl_trang_thai = 'cancelled') AS cancelled
       FROM vkl_lich_dat_san`
    );
    const [revenue] = await pool.query<RowDataPacket[]>(
      `SELECT COALESCE(SUM(vkl_so_tien), 0) AS total
       FROM vkl_thanh_toan
       WHERE vkl_trang_thai = 'paid'`
    );
    const [consultations] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total, SUM(vkl_trang_thai = 'new') AS pending
       FROM vkl_tu_van`
    );
    return {
      users: users[0],
      courts: courts[0],
      bookings: bookings[0],
      revenue: revenue[0],
      consultations: consultations[0],
    };
  },
};
