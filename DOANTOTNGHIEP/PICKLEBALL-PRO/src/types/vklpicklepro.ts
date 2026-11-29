import type {
  VklNguoiDung as BaseVklNguoiDung,
  VklSan as BaseVklSan,
  VklLichDatSan as BaseVklLichDatSan,
  VklGhiChuDatSan as BaseVklGhiChuDatSan
} from './vkltypes';

export interface VklNguoiDung extends BaseVklNguoiDung {
  vkl_hang_thanh_vien?: 'regular' | 'vip_silver' | 'vip_gold' | 'vip_diamond';
  vkl_han_vip?: string;
}

export interface VklSan extends BaseVklSan {}
export interface VklGhiChuDatSan extends BaseVklGhiChuDatSan {}
export interface VklLichDatSan extends BaseVklLichDatSan {
  vkl_hinh_thuc_thanh_toan?: 'on_court' | 'online_qr' | 'online' | 'direct_at_court';
}

export type {
  UserRole,
  UserStatus,
  CourtType,
  CourtStatus,
  BookingStatus,
  PaymentStatus,
  PaymentMethod,
  NoteType,
  VipTierId,
  VklThanhToan,
  VklHoaDon,
  VklDichVu,
  VklKhuyenMai
} from './vkltypes';

export interface VklGoiVip {
  id: string;
  ten_goi: string;
  hang: 'vip_silver' | 'vip_gold' | 'vip_diamond';
  gia_tuan: number;
  gia_thang: number;
  giam_gia_phan_tram: number;
  dac_quyen_theo_tuan: string[];
  dac_quyen_theo_thang: string[];
  mau_the: string;
  badge: string;
  pho_bien?: boolean;
}

export interface CreateBookingDTO {
  vkl_hinh_thuc_thanh_toan: 'on_court' | 'online_qr' | 'online' | 'direct_at_court';
  vkl_ma_dat_san?: string;
  vkl_ma_nguoi_dung?: number | null;
  vkl_ma_san: number;
  vkl_ngay_dat: string;
  vkl_gio_bat_dau: string;
  vkl_gio_ket_thuc: string;
  vkl_doi_tuong: string;
  vkl_ten_nguoi_dat: string;
  vkl_sdt_nguoi_dat: string;
  vkl_ghi_chu?: string;
}

export interface VklViewChiTietDatSan {
  vkl_ma_lich_dat: number;
  vkl_ma_dat_san: string;
  vkl_ten_san: string;
  vkl_so_san: number;
  vkl_dia_chi: string;
  vkl_mo_ta: string;
  vkl_ngay_dat: string;
  vkl_gio_bat_dau: string;
  vkl_gio_ket_thuc: string;
  vkl_doi_tuong: string;
  vkl_tong_gio: number;
  vkl_gia_moi_gio: number;
  vkl_tong_tien: number;
  vkl_trang_thai: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  vkl_trang_thai_thanh_toan: 'unpaid' | 'paid' | 'refunded';
  vkl_hinh_thuc_thanh_toan: 'on_court' | 'online_qr' | 'online' | 'direct_at_court';
  vkl_ten_nguoi_dat: string;
  vkl_sdt_nguoi_dat: string;
  vkl_ghi_chu?: string;
  vkl_email_nguoi_dat?: string;
  vkl_ngay_tao: string;
}
