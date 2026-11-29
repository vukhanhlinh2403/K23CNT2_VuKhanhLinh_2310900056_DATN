export type UserRole = 'admin' | 'customer';
export type UserStatus = 'active' | 'inactive' | 'locked';
export type CourtType = 'indoor' | 'outdoor';
export type CourtStatus = 'available' | 'maintenance' | 'inactive';
export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';
export type PaymentMethod = 'vietqr' | 'cash' | 'bank_transfer' | 'online' | 'direct_at_court';
export type PaymentRecordStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type DayType = 'weekday' | 'weekend';
export type TimePeriod = 'morning' | 'afternoon' | 'evening';
export type MaintenanceStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type ServiceUnit = 'lan' | 'gio' | 'bo' | 'nguoi';

// Gói VIP theo tuần và theo tháng
export type VipCycle = 'weekly' | 'monthly';
export type VipTierId = 'rookie_week' | 'warrior_week' | 'silver_month' | 'gold_month' | 'diamond_month';

export interface VklVipBenefit {
  title: string;
  desc: string;
  highlight?: boolean;
}

export interface VklVipPackage {
  id: VipTierId;
  name: string;
  badge: string;
  cycle: VipCycle;
  price: number;
  periodText: string;
  discountCourtPercent: number;
  freeHoursPerCycle: number;
  freeWaterBottles: number;
  freeEquipments: boolean;
  fixedSlotReservation: boolean; // Giữ lịch cố định
  priorityBookingDays: number; // Đặt trước N ngày
  description: string;
  benefits: string[];
  popular?: boolean;
  colorScheme: {
    bg: string;
    border: string;
    text: string;
    badgeBg: string;
  };
}

// 1. Bảng: vkl_nguoi_dung
export interface VklNguoiDung {
  vkl_ma_nguoi_dung: number;
  vkl_ho_ten: string;
  vkl_email: string;
  vkl_so_dien_thoai: string;
  vkl_mat_khau?: string;
  vkl_vai_tro: UserRole;
  vkl_trang_thai: UserStatus;
  vkl_ngay_tao?: string;
  vkl_ngay_cap_nhat?: string;
  vkl_vip_tier?: VipTierId | null;
  vkl_vip_expire_date?: string | null;
}

// 2. Bảng: vkl_san (Đã bỏ vkl_gia_moi_gio, giá theo bảng vkl_bang_gia)
export interface VklSan {
  vkl_ma_san: number;
  vkl_so_san: number;
  vkl_ten_san: string;
  vkl_dia_chi: string;
  vkl_mo_ta: string;
  vkl_loai_san: CourtType;
  vkl_trang_thai: CourtStatus;
  vkl_ngay_tao?: string;
  vkl_hinh_anh?: string;
  vkl_tien_ich?: string[];
  vkl_kich_thuoc?: string;
}

// 3. Bảng: vkl_bao_tri_san
export interface VklBaoTriSan {
  vkl_ma_bao_tri: number;
  vkl_ma_san: number;
  vkl_tieu_de: string;
  vkl_noi_dung?: string | null;
  vkl_thoi_gian_bat_dau: string; // YYYY-MM-DD HH:mm:ss hoặc ISO
  vkl_thoi_gian_ket_thuc: string;
  vkl_trang_thai: MaintenanceStatus;
  vkl_nguoi_tao?: number | null;
  vkl_ngay_tao?: string;
  vkl_so_san?: number;
  vkl_ten_san?: string;
}

// 4. Bảng: vkl_bang_gia
export interface VklBangGia {
  vkl_ma_bang_gia: number;
  vkl_loai_ngay: DayType;
  vkl_buoi: TimePeriod;
  vkl_gio_bat_dau: string; // HH:mm hoặc HH:mm:ss
  vkl_gio_ket_thuc: string; // HH:mm hoặc HH:mm:ss
  vkl_gia_moi_gio: number;
  vkl_ngay_cap_nhat?: string;
}

// 5. Bảng: vkl_khuyen_mai
export interface VklKhuyenMai {
  vkl_ma_khuyen_mai: number;
  vkl_ma_khuyen_mai_code: string;
  vkl_ten_khuyen_mai: string;
  vkl_mo_ta?: string | null;
  vkl_loai_giam: 'percent' | 'fixed';
  vkl_gia_tri: number;
  vkl_don_toi_thieu: number;
  vkl_giam_toi_da?: number | null;
  vkl_ngay_bat_dau: string;
  vkl_ngay_ket_thuc: string;
  vkl_so_luong?: number | null;
  vkl_da_su_dung: number;
  vkl_trang_thai: 'active' | 'inactive' | 'expired';
  vkl_ngay_tao?: string;
}

// 10. Bảng: vkl_chi_tiet_dich_vu
export interface VklChiTietDichVu {
  vkl_ma_chi_tiet_dich_vu?: number;
  vkl_ma_lich_dat?: number;
  vkl_ma_dich_vu: number;
  vkl_ma_dich_vu_code?: string;
  vkl_ten_dich_vu?: string;
  vkl_don_vi?: ServiceUnit;
  vkl_so_luong: number;
  vkl_don_gia: number;
  vkl_thanh_tien: number;
  vkl_ghi_chu?: string | null;
  vkl_ngay_tao?: string;
}

// 7. Bảng: vkl_chi_tiet_gia_dat_san
export interface VklChiTietGiaDatSan {
  vkl_ma_chi_tiet_gia?: number;
  vkl_ma_lich_dat: number;
  vkl_buoi: TimePeriod;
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
  vkl_trang_thai_cu: string | null;
  vkl_trang_thai_moi: string;
  vkl_nguoi_thuc_hien: string;
  vkl_ghi_chu?: string | null;
  vkl_thoi_gian: string;
}

// 6. Bảng: vkl_lich_dat_san
export interface VklLichDatSan {
  vkl_ma_lich_dat: number;
  vkl_ma_dat_san: string; // VD: PP-DEMO-001 hoặc PP-20261123-XXXX
  vkl_ma_nguoi_dung?: number | null;
  vkl_ma_san: number;
  vkl_ngay_dat: string; // Định dạng YYYY-MM-DD
  vkl_gio_bat_dau: string; // HH:mm hoặc HH:mm:ss
  vkl_gio_ket_thuc: string; // HH:mm hoặc HH:mm:ss
  vkl_doi_tuong: string;
  vkl_tong_gio: number;
  vkl_gia_moi_gio: number; // Giá trung bình theo vkl_bang_gia
  vkl_tong_tien: number; // Tiền thuê sân trước giảm & dịch vụ
  vkl_ma_khuyen_mai?: number | null;
  vkl_ma_khuyen_mai_code?: string | null;
  vkl_tien_giam: number; // Tiền giảm giá khuyến mãi / VIP
  vkl_tien_dich_vu: number; // Tổng tiền dịch vụ
  vkl_tong_thanh_toan: number; // Tổng phải trả cuối cùng = max(0, vkl_tong_tien + vkl_tien_dich_vu - vkl_tien_giam)
  vkl_ten_nguoi_dat: string;
  vkl_sdt_nguoi_dat: string;
  vkl_ghi_chu?: string | null;
  vkl_trang_thai: BookingStatus;
  vkl_trang_thai_thanh_toan: PaymentStatus;
  vkl_ngay_tao?: string;
  vkl_ngay_cap_nhat?: string;
  // Trường ghép nối UI (không bắt buộc trên DB)
  vkl_phuong_thuc_thanh_toan?: PaymentMethod;
  vkl_dich_vu_kem?: VklChiTietDichVu[];
  vkl_chi_tiet_gia?: VklChiTietGiaDatSan[];
  vkl_qua_tang?: string;
  vkl_ten_san?: string;
  vkl_so_san?: number;
  vkl_dia_chi?: string;
  vkl_email_nguoi_dat?: string;
  // Trường tạm thời 
  vkl_doi_lich_tam?: {
    san_cu: string;
    ngay_cu: string;
    gio_cu: string;
    ly_do?: string;
    chenh_lech: number;
    thoi_gian: string;
  } | null;
}

// Item chọn sân + khung giờ khi đặt nhiều sân cùng lúc
export interface VklBookingSlotItem {
  courtId: number;
  courtName: string;
  startTime: string;
  endTime: string;
  selectedHours?: string[];
  totalHours: number;
  pricePerHour: number;
}

// 11. Bảng: vkl_thanh_toan
export interface VklThanhToan {
  vkl_ma_thanh_toan: number;
  vkl_ma_giao_dich: string;
  vkl_ma_lich_dat: number;
  vkl_phuong_thuc: 'vietqr' | 'cash' | 'bank_transfer';
  vkl_so_tien: number;
  vkl_trang_thai: PaymentRecordStatus;
  vkl_ma_tham_chieu_ngan_hang?: string | null;
  vkl_noi_dung?: string | null;
  vkl_thoi_gian_thanh_toan?: string | null;
  vkl_ngay_tao: string;
  // Trường ghép nối hiển thị hóa đơn
  vkl_ma_dat_san?: string;
  vkl_tong_tien?: number;
  vkl_tien_giam?: number;
  vkl_tien_dich_vu?: number;
  vkl_tong_thanh_toan?: number;
}

// Hóa đơn tổng hợp động từ /api/invoices (vkl_thanh_toan JOIN vkl_lich_dat_san JOIN vkl_san)
export interface VklInvoice {
  vkl_ma_thanh_toan: number;
  vkl_so_hoa_don: string;
  vkl_ma_giao_dich: string;
  vkl_ma_lich_dat: number;
  vkl_phuong_thuc: 'vietqr' | 'cash' | 'bank_transfer';
  vkl_tong_tien: number; // Số tiền thanh toán
  vkl_trang_thai: PaymentRecordStatus;
  vkl_thoi_gian_thanh_toan?: string | null;
  vkl_ngay_tao: string;
  vkl_ma_dat_san: string;
  vkl_ngay_dat: string;
  vkl_tien_san: number;
  vkl_tien_giam: number;
  vkl_tien_dich_vu: number;
  vkl_tong_thanh_toan: number;
  vkl_ten_nguoi_dat: string;
  vkl_sdt_nguoi_dat: string;
  vkl_ten_san: string;
  vkl_email?: string | null;
}

// 9. Bảng: vkl_dich_vu
export interface VklDichVu {
  vkl_ma_dich_vu: number;
  vkl_ma_dich_vu_code: string;
  vkl_ten_dich_vu: string;
  vkl_mo_ta?: string | null;
  vkl_don_gia: number;
  vkl_don_vi: ServiceUnit;
  vkl_trang_thai: 'active' | 'inactive';
  vkl_ngay_tao?: string;
  vkl_icon?: string;
}

// Khung nhìn chi tiết đơn đặt sân: vkl_view_chi_tiet_dat_san
export interface VklViewChiTietDatSan extends VklLichDatSan {
  vkl_ten_san: string;
  vkl_so_san: number;
  vkl_dia_chi: string;
  vkl_mo_ta: string;
  vkl_email_nguoi_dat?: string;
}

// Cấu hình cài đặt hệ thống (Cụm sân, Hotline, VietQR)
export interface VklSystemSettings {
  address: string;
  hotline: string;
  openingHours: string;
  courtStandard: string;
  bankName: string;
  bankAccount: string;
  accountOwner: string;
  bankCode: string;
}

// Thông báo hệ thống cho Admin
export interface VklAdminNotification {
  id: number;
  type?: 'new_booking' | 'payment' | 'vip_registration' | 'system' | 'consultation';
  title: string;
  desc: string;
  time: string;
  timestamp: number;
  isUnread: boolean;
  bookingId?: number;
  customerName?: string;
  courtName?: string;
  amount?: number;
  consultationId?: number;
}

// Trạng thái yêu cầu tư vấn theo SQL: new | processing | contacted | completed | cancelled
export type TuVanStatus = 'new' | 'processing' | 'contacted' | 'completed' | 'cancelled';

// 12. Bảng: vkl_tu_van
export interface VklTuVan {
  vkl_ma_tu_van: number;
  vkl_ma_yeu_cau: string; // VD: TV001..TV010 hoặc TV-XXXXXX
  vkl_ma_nguoi_dung?: number | null;
  vkl_ho_ten: string;
  vkl_email?: string | null;
  vkl_so_dien_thoai: string;
  vkl_chu_de: string;
  vkl_noi_dung: string;
  vkl_trang_thai: TuVanStatus;
  vkl_phan_hoi?: string | null;
  vkl_ngay_tao: string;
  vkl_ngay_cap_nhat?: string;
  // Trường phụ trợ UI đặt lịch chuyên viên
  vkl_chuyen_vien?: string;
  vkl_ngay_mong_muon?: string;
  vkl_khung_gio_mong_muon?: string;
}
