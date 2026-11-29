import type { RowDataPacket, ResultSetHeader } from "mysql2/promise";
import pool from "../config/vkldatabase";

export interface VklUser extends RowDataPacket {
  vkl_ma_nguoi_dung: number;
  vkl_ho_ten: string;
  vkl_email: string;
  vkl_so_dien_thoai: string | null;
  vkl_mat_khau?: string;
  vkl_vai_tro: "admin" | "customer";
  vkl_trang_thai: "active" | "inactive" | "locked";
  vkl_ngay_tao: Date;
  vkl_ngay_cap_nhat: Date;
}

export const VklUserModel = {
  async findAll(): Promise<VklUser[]> {
    const [rows] = await pool.query<VklUser[]>(
      `SELECT vkl_ma_nguoi_dung, vkl_ho_ten, vkl_email, vkl_so_dien_thoai,
              vkl_vai_tro, vkl_trang_thai, vkl_ngay_tao, vkl_ngay_cap_nhat
       FROM vkl_nguoi_dung ORDER BY vkl_ngay_tao DESC`
    );
    return rows;
  },
  async findById(id: number): Promise<VklUser | null> {
    const [rows] = await pool.query<VklUser[]>(
      "SELECT * FROM vkl_nguoi_dung WHERE vkl_ma_nguoi_dung = ? LIMIT 1", [id]
    );
    return rows[0] ?? null;
  },
  async findByEmail(email: string): Promise<VklUser | null> {
    const [rows] = await pool.query<VklUser[]>(
      "SELECT * FROM vkl_nguoi_dung WHERE vkl_email = ? LIMIT 1", [email]
    );
    return rows[0] ?? null;
  },
  async create(data: Pick<VklUser, "vkl_ho_ten" | "vkl_email" | "vkl_mat_khau"> &
    Partial<Pick<VklUser, "vkl_so_dien_thoai" | "vkl_vai_tro" | "vkl_trang_thai">>): Promise<number> {
    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO vkl_nguoi_dung
       (vkl_ho_ten, vkl_email, vkl_so_dien_thoai, vkl_mat_khau, vkl_vai_tro, vkl_trang_thai)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [data.vkl_ho_ten, data.vkl_email, data.vkl_so_dien_thoai ?? null,
       data.vkl_mat_khau, data.vkl_vai_tro ?? "customer", data.vkl_trang_thai ?? "active"]
    );
    return result.insertId;
  },
  async update(id: number, data: Partial<VklUser>): Promise<boolean> {
    const allowed = ["vkl_ho_ten", "vkl_email", "vkl_so_dien_thoai", "vkl_mat_khau", "vkl_vai_tro", "vkl_trang_thai"] as const;
    const entries = allowed.filter((key) => data[key] !== undefined);
    if (!entries.length) return false;
    const sql = entries.map((key) => `\`${key}\` = ?`).join(", ");
    const values = entries.map((key) => data[key]);
    const [result] = await pool.query<ResultSetHeader>(
      `UPDATE vkl_nguoi_dung SET ${sql} WHERE vkl_ma_nguoi_dung = ?`, [...values, id]
    );
    return result.affectedRows > 0;
  },
  async delete(id: number): Promise<boolean> {
    const [result] = await pool.query<ResultSetHeader>(
      "DELETE FROM vkl_nguoi_dung WHERE vkl_ma_nguoi_dung = ?", [id]
    );
    return result.affectedRows > 0;
  },
};
