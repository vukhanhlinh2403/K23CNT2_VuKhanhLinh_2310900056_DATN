
export interface VklInvoice {
  vkl_ma_thanh_toan: number;
  vkl_ma_lich_dat: number;
  vkl_so_hoa_don: string;
  vkl_ma_giao_dich: string;
  vkl_ma_dat_san: string;
  vkl_tien_san: number;
  vkl_tien_giam: number;
  vkl_tien_dich_vu: number;
  vkl_tong_tien: number;
  vkl_phuong_thuc: "vietqr" | "cash" | "bank_transfer";
  vkl_trang_thai: "pending" | "paid" | "failed" | "refunded";
  vkl_thoi_gian_thanh_toan?: Date | null;
  vkl_ngay_phat_hanh: Date;
}
