
export interface VklPromotion {
  vkl_ma_khuyen_mai: number;
  vkl_ma_khuyen_mai_code: string;
  vkl_ten_khuyen_mai: string;
  vkl_mo_ta?: string | null;
  vkl_loai_giam: "percent" | "fixed";
  vkl_gia_tri: number;
  vkl_don_toi_thieu: number;
  vkl_giam_toi_da?: number | null;
  vkl_ngay_bat_dau: Date;
  vkl_ngay_ket_thuc: Date;
  vkl_so_luong?: number | null;
  vkl_da_su_dung: number;
  vkl_trang_thai: "active" | "inactive" | "expired";
  vkl_ngay_tao?: Date;
}
