
export type UserRole = 'admin' | 'customer';
export type UserStatus = 'active' | 'inactive' | 'locked';
export type CourtType = 'indoor' | 'outdoor';
export type CourtStatus = 'available' | 'maintenance' | 'inactive';
export type MaintenanceStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type DayType = 'weekday' | 'weekend';
export type SessionType = 'morning' | 'afternoon' | 'evening';
export type DiscountType = 'percent' | 'fixed';
export type PromotionStatus = 'active' | 'inactive' | 'expired';
export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';
export type PaymentMethod = 'vietqr' | 'cash' | 'bank_transfer';
export type PaymentTransactionStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type ServiceUnit = 'lan' | 'gio' | 'bo' | 'nguoi';
export type ServiceStatus = 'active' | 'inactive';
export type ConsultationStatus = 'new' | 'processing' | 'contacted' | 'completed' | 'cancelled';

// 1. Bảng: vkl_nguoi_dung
export interface VklNguoiDung {
  vkl_ma_nguoi_dung: number;
  vkl_ho_ten: string;
  vkl_email: string;
  vkl_so_dien_thoai?: string | null;
  vkl_mat_khau?: string;
  vkl_vai_tro: UserRole;
  vkl_trang_thai: UserStatus;
  vkl_ngay_tao?: string;
  vkl_ngay_cap_nhat?: string;
}

// 2. Bảng: vkl_san (không còn vkl_gia_moi_gio; giá tính qua vkl_bang_gia)
export interface VklSan {
  vkl_ma_san: number;
  vkl_so_san: number;
  vkl_ten_san: string;
  vkl_dia_chi: string;
  vkl_mo_ta?: string | null;
  vkl_loai_san: CourtType;
  vkl_trang_thai: CourtStatus;
  vkl_ngay_tao?: string;
}

// 3. Bảng: vkl_bao_tri_san
export interface VklBaoTriSan {
  vkl_ma_bao_tri: number;
  vkl_ma_san: number;
  vkl_tieu_de: string;
  vkl_noi_dung?: string | null;
  vkl_thoi_gian_bat_dau: string;
  vkl_thoi_gian_ket_thuc: string;
  vkl_trang_thai: MaintenanceStatus;
  vkl_nguoi_tao?: number | null;
  vkl_ngay_tao?: string;
}

// 4. Bảng: vkl_bang_gia
export interface VklBangGia {
  vkl_ma_bang_gia: number;
  vkl_loai_ngay: DayType;
  vkl_buoi: SessionType;
  vkl_gio_bat_dau: string;
  vkl_gio_ket_thuc: string;
  vkl_gia_moi_gio: number;
  vkl_ngay_cap_nhat?: string;
}

// 5. Bảng: vkl_khuyen_mai
export interface VklKhuyenMai {
  vkl_ma_khuyen_mai: number;
  vkl_ma_khuyen_mai_code: string;
  vkl_ten_khuyen_mai: string;
  vkl_mo_ta?: string | null;
  vkl_loai_giam: DiscountType;
  vkl_gia_tri: number;
  vkl_don_toi_thieu: number;
  vkl_giam_toi_da?: number | null;
  vkl_ngay_bat_dau: string;
  vkl_ngay_ket_thuc: string;
  vkl_so_luong?: number | null;
  vkl_da_su_dung: number;
  vkl_trang_thai: PromotionStatus;
  vkl_ngay_tao?: string;
}

// 6. Bảng: vkl_lich_dat_san
export interface VklLichDatSan {
  vkl_ma_lich_dat: number;
  vkl_ma_dat_san: string;
  vkl_ma_nguoi_dung?: number | null;
  vkl_ma_san: number;
  vkl_ngay_dat: string;
  vkl_gio_bat_dau: string;
  vkl_gio_ket_thuc: string;
  vkl_doi_tuong: string;
  vkl_tong_gio: number;
  vkl_gia_moi_gio: number;
  vkl_tong_tien: number;
  vkl_ma_khuyen_mai?: number | null;
  vkl_tien_giam: number;
  vkl_tien_dich_vu: number;
  vkl_tong_thanh_toan: number;
  vkl_ten_nguoi_dat: string;
  vkl_sdt_nguoi_dat: string;
  vkl_ghi_chu?: string | null;
  vkl_trang_thai: BookingStatus;
  vkl_trang_thai_thanh_toan: PaymentStatus;
  vkl_ngay_tao?: string;
  vkl_ngay_cap_nhat?: string;
}

// 7. Bảng: vkl_chi_tiet_gia_dat_san
export interface VklChiTietGiaDatSan {
  vkl_ma_chi_tiet_gia: number;
  vkl_ma_lich_dat: number;
  vkl_buoi: SessionType;
  vkl_gio_bat_dau: string;
  vkl_gio_ket_thuc: string;
  vkl_so_gio: number;
  vkl_don_gia: number;
  vkl_thanh_tien: number;
}

// 8. Bảng: vkl_lich_su_dat_san
export interface VklLichSuDatSan {
  vkl_ma_lich_su: number;
  vkl_ma_lich_dat: number;
  vkl_trang_thai_cu?: string | null;
  vkl_trang_thai_moi: string;
  vkl_nguoi_thuc_hien: string;
  vkl_ghi_chu?: string | null;
  vkl_thoi_gian?: string;
}

// 9. Bảng: vkl_dich_vu
export interface VklDichVu {
  vkl_ma_dich_vu: number;
  vkl_ma_dich_vu_code: string;
  vkl_ten_dich_vu: string;
  vkl_mo_ta?: string | null;
  vkl_don_gia: number;
  vkl_don_vi: ServiceUnit;
  vkl_trang_thai: ServiceStatus;
  vkl_ngay_tao?: string;
}

// 10. Bảng: vkl_chi_tiet_dich_vu
export interface VklChiTietDichVu {
  vkl_ma_chi_tiet_dich_vu: number;
  vkl_ma_lich_dat: number;
  vkl_ma_dich_vu: number;
  vkl_so_luong: number;
  vkl_don_gia: number;
  vkl_thanh_tien: number;
  vkl_ghi_chu?: string | null;
  vkl_ngay_tao?: string;
}

// 11. Bảng: vkl_thanh_toan
export interface VklThanhToan {
  vkl_ma_thanh_toan: number;
  vkl_ma_giao_dich: string;
  vkl_ma_lich_dat: number;
  vkl_phuong_thuc: PaymentMethod;
  vkl_so_tien: number;
  vkl_trang_thai: PaymentTransactionStatus;
  vkl_ma_tham_chieu_ngan_hang?: string | null;
  vkl_noi_dung?: string | null;
  vkl_thoi_gian_thanh_toan?: string | null;
  vkl_ngay_tao?: string;
}

// 12. Bảng: vkl_tu_van
export interface VklTuVan {
  vkl_ma_tu_van: number;
  vkl_ma_yeu_cau: string;
  vkl_ma_nguoi_dung?: number | null;
  vkl_ho_ten: string;
  vkl_email?: string | null;
  vkl_so_dien_thoai: string;
  vkl_chu_de: string;
  vkl_noi_dung: string;
  vkl_trang_thai: ConsultationStatus;
  vkl_phan_hoi?: string | null;
  vkl_ngay_tao?: string;
  vkl_ngay_cap_nhat?: string;
}

// View: vkl_view_chi_tiet_dat_san
export interface VklViewChiTietDatSan {
  vkl_ma_lich_dat: number;
  vkl_ma_dat_san: string;
  vkl_ten_san: string;
  vkl_so_san: number;
  vkl_dia_chi: string;
  vkl_mo_ta?: string | null;
  vkl_ngay_dat: string;
  vkl_gio_bat_dau: string;
  vkl_gio_ket_thuc: string;
  vkl_doi_tuong: string;
  vkl_tong_gio: number;
  vkl_gia_moi_gio: number;
  vkl_tong_tien: number;
  vkl_ma_khuyen_mai?: number | null;
  vkl_tien_giam: number;
  vkl_tien_dich_vu: number;
  vkl_tong_thanh_toan: number;
  vkl_trang_thai: BookingStatus;
  vkl_trang_thai_thanh_toan: PaymentStatus;
  vkl_ten_nguoi_dat: string;
  vkl_sdt_nguoi_dat: string;
  vkl_ghi_chu?: string | null;
  vkl_email_nguoi_dat?: string | null;
  vkl_ngay_tao: string;
}

// DTO đặt sân
export interface CreateBookingDTO {
  vkl_ma_dat_san?: string;
  vkl_ma_nguoi_dung?: number | null;
  vkl_ma_san: number;
  vkl_ngay_dat: string;
  vkl_gio_bat_dau: string;
  vkl_gio_ket_thuc: string;
  vkl_doi_tuong?: string;
  vkl_ma_khuyen_mai?: number | null;
  vkl_ma_khuyen_mai_code?: string;
  vkl_ten_nguoi_dat: string;
  vkl_sdt_nguoi_dat: string;
  vkl_ghi_chu?: string;
  services?: Array<{ vkl_ma_dich_vu: number; vkl_so_luong: number; vkl_ghi_chu?: string }>;
}
