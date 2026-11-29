
export interface VklPayment {
  vkl_ma_thanh_toan: number;
  vkl_ma_giao_dich: string;
  vkl_ma_lich_dat: number;
  vkl_phuong_thuc: "vietqr" | "cash" | "bank_transfer";
  vkl_so_tien: number;
  vkl_trang_thai: "pending" | "paid" | "failed" | "refunded";
  vkl_ma_tham_chieu_ngan_hang?: string | null;
  vkl_noi_dung?: string | null;
  vkl_thoi_gian_thanh_toan?: Date | null;
  vkl_ngay_tao?: Date;
}
