import { RowDataPacket, ResultSetHeader } from "mysql2";
import pool from "../config/vkldatabase";

export interface VklCourt extends RowDataPacket {
  vkl_ma_san: number;
  vkl_so_san: number;
  vkl_ten_san: string;
  vkl_dia_chi: string;
  vkl_mo_ta: string | null;
  vkl_loai_san: "indoor" | "outdoor";
  vkl_trang_thai: "available" | "maintenance" | "inactive";
  vkl_ngay_tao: Date;
}

export interface VklCourtPricing extends RowDataPacket {
  vkl_ma_bang_gia: number;
  vkl_loai_ngay: "weekday" | "weekend";
  vkl_buoi: "morning" | "afternoon" | "evening";
  vkl_gio_bat_dau: string;
  vkl_gio_ket_thuc: string;
  vkl_gia_moi_gio: number;
  vkl_ngay_cap_nhat: Date;
}

export interface VklCourtMaintenance extends RowDataPacket {
  vkl_ma_bao_tri: number;
  vkl_ma_san: number;
  vkl_tieu_de: string;
  vkl_noi_dung: string | null;
  vkl_thoi_gian_bat_dau: Date;
  vkl_thoi_gian_ket_thuc: Date;
  vkl_trang_thai: "scheduled" | "in_progress" | "completed" | "cancelled";
  vkl_nguoi_tao: number | null;
  vkl_ngay_tao: Date;
}

export const VklCourtModel = {
  async findAll(): Promise<VklCourt[]> {
    const [rows] = await pool.query<VklCourt[]>("SELECT * FROM vkl_san ORDER BY vkl_so_san");
    return rows;
  },
  async findById(id: number): Promise<VklCourt | null> {
    const [rows] = await pool.query<VklCourt[]>(
      "SELECT * FROM vkl_san WHERE vkl_ma_san = ? LIMIT 1", [id]
    );
    return rows[0] ?? null;
  },
  async create(data: Omit<VklCourt, "vkl_ma_san" | "vkl_ngay_tao">): Promise<number> {
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO vkl_san
       (vkl_so_san, vkl_ten_san, vkl_dia_chi, vkl_mo_ta, vkl_loai_san, vkl_trang_thai)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [data.vkl_so_san, data.vkl_ten_san, data.vkl_dia_chi, data.vkl_mo_ta ?? null,
       data.vkl_loai_san ?? "indoor", data.vkl_trang_thai ?? "available"]
    );
    return result.insertId;
  },
  async updateStatus(id: number, status: VklCourt["vkl_trang_thai"]): Promise<boolean> {
    const [result] = await pool.execute<ResultSetHeader>(
      "UPDATE vkl_san SET vkl_trang_thai = ? WHERE vkl_ma_san = ?", [status, id]
    );
    return result.affectedRows > 0;
  },
  async delete(id: number): Promise<boolean> {
    const [result] = await pool.execute<ResultSetHeader>(
      "UPDATE vkl_san SET vkl_trang_thai = 'inactive' WHERE vkl_ma_san = ?", [id]
    );
    return result.affectedRows > 0;
  },
  async findPricing(): Promise<VklCourtPricing[]> {
    const [rows] = await pool.query<VklCourtPricing[]>(
      "SELECT * FROM vkl_bang_gia ORDER BY FIELD(vkl_loai_ngay, 'weekday', 'weekend'), vkl_gio_bat_dau"
    );
    return rows;
  },
  async findMaintenance(courtId?: number): Promise<VklCourtMaintenance[]> {
    if (courtId) {
      const [rows] = await pool.query<VklCourtMaintenance[]>(
        "SELECT * FROM vkl_bao_tri_san WHERE vkl_ma_san = ? ORDER BY vkl_thoi_gian_bat_dau DESC",
        [courtId]
      );
      return rows;
    }
    const [rows] = await pool.query<VklCourtMaintenance[]>(
      "SELECT * FROM vkl_bao_tri_san ORDER BY vkl_thoi_gian_bat_dau DESC"
    );
    return rows;
  },
};
