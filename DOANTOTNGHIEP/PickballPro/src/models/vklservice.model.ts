
export interface VklService {
  vkl_ma_dich_vu: number;
  vkl_ma_dich_vu_code: string;
  vkl_ten_dich_vu: string;
  vkl_mo_ta?: string | null;
  vkl_don_gia: number;
  vkl_don_vi: "lan" | "gio" | "bo" | "nguoi";
  vkl_trang_thai: "active" | "inactive";
  vkl_ngay_tao?: Date;
}

export interface VklConsultation {
  vkl_ma_tu_van: number;
  vkl_ma_yeu_cau: string;
  vkl_ma_nguoi_dung?: number | null;
  vkl_ho_ten: string;
  vkl_email?: string | null;
  vkl_so_dien_thoai: string;
  vkl_chu_de: string;
  vkl_noi_dung: string;
  vkl_trang_thai: "new" | "processing" | "contacted" | "completed" | "cancelled";
  vkl_phan_hoi?: string | null;
  vkl_ngay_tao?: Date;
  vkl_ngay_cap_nhat?: Date;
}
