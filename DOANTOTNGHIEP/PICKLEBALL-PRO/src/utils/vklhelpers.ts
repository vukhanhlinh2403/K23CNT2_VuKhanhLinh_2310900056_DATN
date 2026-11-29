import {
  BookingStatus,
  PaymentStatus,
  PaymentMethod,
  PaymentRecordStatus,
  CourtStatus,
  UserStatus,
  TuVanStatus,
  MaintenanceStatus,
  ServiceUnit,
  DayType,
  TimePeriod,
  VklBangGia,
  VklChiTietGiaDatSan,
  VklLichDatSan
} from '../types/vkltypes';

// Định dạng tiền tệ VNĐ (VD: 150.000 ₫)
export function vklFormatCurrency(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0
  }).format(amount);
}

// Định dạng ngày theo kiểu Việt Nam: DD/MM/YYYY
export function vklFormatDate(dateStr: string): string {
  if (!dateStr) return '';
  const cleanDate = dateStr.split('T')[0];
  const [year, month, day] = cleanDate.split('-');
  if (!year || !month || !day) return dateStr;
  return `${day}/${month}/${year}`;
}

export function vklFormatTimeHHMM(timeStr: string): string {
  if (!timeStr) return '';
  return timeStr.slice(0, 5);
}

// Sinh mã đặt sân duy nhất: PP-YYYYMMDD-XXXX
export function vklGenerateBookingCode(dateStr: string): string {
  const cleanDate = (dateStr || new Date().toISOString().split('T')[0]).replace(/-/g, '');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `PP-${cleanDate}-${randomSuffix}`;
}

// Sinh mã giao dịch thanh toán: PP-PAY-XXXXXX
export function vklGeneratePaymentCode(): string {
  return `PP-PAY-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
}

// Tạo URL ảnh VietQR chuẩn Ngân hàng cho thanh toán trực tuyến
export function vklGenerateVietQrUrl(params: {
  bankCode?: string;
  accountNumber?: string;
  accountName?: string;
  amount: number;
  memo: string;
}): string {
  const bank = params.bankCode || 'MB';
  const acc = params.accountNumber || '0900000000';
  const name = encodeURIComponent(params.accountName || 'PICKLEPRO SAN BAI');
  const desc = encodeURIComponent(params.memo);
  return `https://img.vietqr.io/image/${bank}-${acc}-compact2.png?amount=${params.amount}&addInfo=${desc}&accountName=${name}`;
}

// Helper lấy và lưu LocalStorage an toàn
export function vklGetStorage<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(`picklepro_${key}`);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.warn(`Lỗi đọc key ${key} từ localStorage:`, error);
    return defaultValue;
  }
}

export function vklSetStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`picklepro_${key}`, JSON.stringify(value));
  } catch (error) {
    console.warn(`Lỗi ghi key ${key} vào localStorage:`, error);
  }
}

// Khớp chính xác DAYOFWEEK(date) IN (1, 7) trong MySQL (0 = CN, 6 = T7)
export function vklGetDayType(dateStr: string): DayType {
  if (!dateStr) return 'weekday';
  const parts = dateStr.split('T')[0].split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return 'weekday';
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const dow = d.getDay();
  return dow === 0 || dow === 6 ? 'weekend' : 'weekday';
}

function toSeconds(timeStr: string): number {
  const [hStr = '0', mStr = '0', sStr = '0'] = timeStr.split(':');
  return Number(hStr) * 3600 + Number(mStr) * 60 + Number(sStr);
}

function formatSecondsToHHMM(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Bảng giá mặc định khớp 100% SQL vkl_bang_gia
export const VKL_DEFAULT_PRICING: VklBangGia[] = [
  { vkl_ma_bang_gia: 1, vkl_loai_ngay: 'weekday', vkl_buoi: 'morning', vkl_gio_bat_dau: '06:00', vkl_gio_ket_thuc: '12:00', vkl_gia_moi_gio: 70000 },
  { vkl_ma_bang_gia: 2, vkl_loai_ngay: 'weekday', vkl_buoi: 'afternoon', vkl_gio_bat_dau: '12:00', vkl_gio_ket_thuc: '17:00', vkl_gia_moi_gio: 70000 },
  { vkl_ma_bang_gia: 3, vkl_loai_ngay: 'weekday', vkl_buoi: 'evening', vkl_gio_bat_dau: '17:00', vkl_gio_ket_thuc: '22:00', vkl_gia_moi_gio: 100000 },
  { vkl_ma_bang_gia: 4, vkl_loai_ngay: 'weekend', vkl_buoi: 'morning', vkl_gio_bat_dau: '06:00', vkl_gio_ket_thuc: '12:00', vkl_gia_moi_gio: 80000 },
  { vkl_ma_bang_gia: 5, vkl_loai_ngay: 'weekend', vkl_buoi: 'afternoon', vkl_gio_bat_dau: '12:00', vkl_gio_ket_thuc: '17:00', vkl_gia_moi_gio: 80000 },
  { vkl_ma_bang_gia: 6, vkl_loai_ngay: 'weekend', vkl_buoi: 'evening', vkl_gio_bat_dau: '17:00', vkl_gio_ket_thuc: '22:00', vkl_gia_moi_gio: 100000 }
];

// Tính giá chi tiết từng buổi giống hệt Trigger vkl_trg_dat_san_them & vkl_trg_dat_san_sau_them
export function vklCalculateSlotPricing(
  dateStr: string,
  startTime: string,
  endTime: string,
  pricingList?: VklBangGia[]
): {
  dayType: DayType;
  totalHours: number;
  averageRate: number;
  totalAmount: number;
  breakdown: Omit<VklChiTietGiaDatSan, 'vkl_ma_chi_tiet_gia' | 'vkl_ma_lich_dat'>[];
} {
  const rows = pricingList && pricingList.length > 0 ? pricingList : VKL_DEFAULT_PRICING;
  const dayType = vklGetDayType(dateStr);
  const startSec = toSeconds(startTime);
  const endSec = toSeconds(endTime);

  const dayRows = rows.filter(r => r.vkl_loai_ngay === dayType);
  const breakdown: Omit<VklChiTietGiaDatSan, 'vkl_ma_chi_tiet_gia' | 'vkl_ma_lich_dat'>[] = [];

  let totalAmount = 0;
  for (const r of dayRows) {
    const pStart = toSeconds(r.vkl_gio_bat_dau);
    const pEnd = toSeconds(r.vkl_gio_ket_thuc);
    if (startSec < pEnd && endSec > pStart) {
      const ovStart = Math.max(startSec, pStart);
      const ovEnd = Math.min(endSec, pEnd);
      const hours = (ovEnd - ovStart) / 3600;
      const lineAmount = Math.round(hours * Number(r.vkl_gia_moi_gio));
      totalAmount += lineAmount;
      breakdown.push({
        vkl_buoi: r.vkl_buoi,
        vkl_gio_bat_dau: formatSecondsToHHMM(ovStart),
        vkl_gio_ket_thuc: formatSecondsToHHMM(ovEnd),
        vkl_so_gio: Math.round(hours * 100) / 100,
        vkl_don_gia: Number(r.vkl_gia_moi_gio),
        vkl_thanh_tien: lineAmount
      });
    }
  }

  const totalHours = Math.max(0, Math.round(((endSec - startSec) / 3600) * 100) / 100);
  const averageRate = totalHours > 0 ? Math.round((totalAmount / totalHours) * 100) / 100 : 0;

  return {
    dayType,
    totalHours,
    averageRate,
    totalAmount,
    breakdown
  };
}

// Lấy giá của 1 khung giờ (VD '08:00') theo ngày
export function vklGetHourRate(dateStr: string, hourStr: string, pricingList?: VklBangGia[]): number {
  const h = parseInt(hourStr.split(':')[0], 10);
  const nextH = `${String(h + 1).padStart(2, '0')}:00`;
  const res = vklCalculateSlotPricing(dateStr, hourStr, nextH, pricingList);
  return res.totalAmount || 70000;
}

export function vklGetCourtMinPrice(pricingList?: VklBangGia[]): number {
  const rows = pricingList && pricingList.length > 0 ? pricingList : VKL_DEFAULT_PRICING;
  return Math.min(...rows.map(r => Number(r.vkl_gia_moi_gio)));
}

export function vklGetCourtMaxPrice(pricingList?: VklBangGia[]): number {
  const rows = pricingList && pricingList.length > 0 ? pricingList : VKL_DEFAULT_PRICING;
  return Math.max(...rows.map(r => Number(r.vkl_gia_moi_gio)));
}

export function vklGetCourtPriceRangeLabel(pricingList?: VklBangGia[]): string {
  const min = vklGetCourtMinPrice(pricingList);
  const max = vklGetCourtMaxPrice(pricingList);
  if (min === max) return `${Math.round(min / 1000)}K/giờ`;
  return `${Math.round(min / 1000)}K - ${Math.round(max / 1000)}K/giờ`;
}

// Lấy tổng tiền cuối cùng phải thanh toán của một lịch đặt
export function vklGetBookingPayable(booking: Pick<VklLichDatSan, 'vkl_tong_thanh_toan' | 'vkl_tong_tien' | 'vkl_tien_dich_vu' | 'vkl_tien_giam'>): number {
  if (typeof booking.vkl_tong_thanh_toan === 'number' && !isNaN(booking.vkl_tong_thanh_toan)) {
    return booking.vkl_tong_thanh_toan;
  }
  return Math.max(0, Number(booking.vkl_tong_tien || 0) + Number(booking.vkl_tien_dich_vu || 0) - Number(booking.vkl_tien_giam || 0));
}

export function vklNormalizePaymentMethod(method?: string | null): 'vietqr' | 'cash' | 'bank_transfer' {
  if (method === 'direct_at_court' || method === 'cash') return 'cash';
  if (method === 'bank_transfer') return 'bank_transfer';
  return 'vietqr';
}

export function vklFormatPeriodLabel(period: TimePeriod): string {
  switch (period) {
    case 'morning': return 'Buổi sáng (06:00 - 12:00)';
    case 'afternoon': return 'Buổi chiều (12:00 - 17:00)';
    case 'evening': return 'Buổi tối (17:00 - 22:00)';
    default: return period;
  }
}

export function vklFormatServiceUnit(unit: ServiceUnit | string): string {
  switch (unit) {
    case 'lan': return 'lần';
    case 'gio': return 'giờ';
    case 'bo': return 'bộ';
    case 'nguoi': return 'người';
    default: return unit;
  }
}

// Cấu hình Badge trạng thái Đặt sân
export function vklGetBookingStatusConfig(status: BookingStatus | string) {
  switch (status) {
    case 'confirmed':
      return {
        label: 'Đã xác nhận',
        color: 'bg-emerald-100 text-emerald-800 border-emerald-300'
      };
    case 'pending':
      return {
        label: 'Chờ duyệt',
        color: 'bg-amber-100 text-amber-800 border-amber-300'
      };
    case 'completed':
      return {
        label: 'Hoàn thành',
        color: 'bg-blue-100 text-blue-800 border-blue-300'
      };
    case 'cancelled':
      return {
        label: 'Đã hủy',
        color: 'bg-rose-100 text-rose-800 border-rose-300'
      };
    default:
      return {
        label: status,
        color: 'bg-gray-100 text-gray-800 border-gray-300'
      };
  }
}

// Cấu hình Badge trạng thái Thanh toán
export function vklGetPaymentStatusConfig(status: PaymentStatus | PaymentRecordStatus | string) {
  switch (status) {
    case 'paid':
      return {
        label: 'Đã thanh toán',
        color: 'bg-emerald-100 text-emerald-800 border-emerald-300'
      };
    case 'unpaid':
      return {
        label: 'Chưa thanh toán',
        color: 'bg-orange-100 text-orange-800 border-orange-300'
      };
    case 'pending':
      return {
        label: 'Đang chờ xử lý',
        color: 'bg-amber-100 text-amber-800 border-amber-300'
      };
    case 'failed':
      return {
        label: 'Thất bại',
        color: 'bg-rose-100 text-rose-800 border-rose-300'
      };
    case 'refunded':
      return {
        label: 'Đã hoàn tiền',
        color: 'bg-purple-100 text-purple-800 border-purple-300'
      };
    default:
      return {
        label: status,
        color: 'bg-gray-100 text-gray-800 border-gray-300'
      };
  }
}

// Cấu hình Hình thức thanh toán (vietqr / bank_transfer / cash)
export function vklGetPaymentMethodConfig(method?: PaymentMethod | string | null) {
  const norm = vklNormalizePaymentMethod(method);
  switch (norm) {
    case 'vietqr':
      return {
        label: 'Trực tuyến (VietQR)',
        icon: 'QrCode',
        shortLabel: 'VietQR Online'
      };
    case 'bank_transfer':
      return {
        label: 'Chuyển khoản ngân hàng',
        icon: 'QrCode',
        shortLabel: 'Chuyển khoản'
      };
    case 'cash':
      return {
        label: 'Tiền mặt tại quầy sân',
        icon: 'Coins',
        shortLabel: 'Tại quầy sân'
      };
    default:
      return {
        label: 'Chưa chọn',
        icon: 'HelpCircle',
        shortLabel: 'Khác'
      };
  }
}

// Cấu hình trạng thái Sân
export function vklGetCourtStatusConfig(status: CourtStatus) {
  switch (status) {
    case 'available':
      return {
        label: 'Sẵn sàng hoạt động',
        color: 'bg-emerald-100 text-emerald-800 border-emerald-200'
      };
    case 'maintenance':
      return {
        label: 'Bảo trì bảo dưỡng',
        color: 'bg-amber-100 text-amber-800 border-amber-200'
      };
    case 'inactive':
      return {
        label: 'Tạm ngừng đón khách',
        color: 'bg-rose-100 text-rose-800 border-rose-200'
      };
  }
}

// Cấu hình trạng thái Người dùng (active | inactive | locked)
export function vklGetUserStatusConfig(status: UserStatus) {
  switch (status) {
    case 'active':
      return { label: 'Đang hoạt động', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    case 'inactive':
      return { label: 'Ngừng hoạt động', color: 'bg-amber-100 text-amber-800 border-amber-200' };
    case 'locked':
      return { label: 'Đã khóa', color: 'bg-rose-100 text-rose-800 border-rose-200' };
  }
}

// Cấu hình trạng thái Tư vấn (new | processing | contacted | completed | cancelled)
export function vklGetTuVanStatusConfig(status: TuVanStatus | string) {
  switch (status) {
    case 'new':
      return { label: 'Yêu cầu mới', color: 'bg-amber-100 text-amber-800 border-amber-200' };
    case 'processing':
      return { label: 'Đang xử lý', color: 'bg-sky-100 text-sky-800 border-sky-200' };
    case 'contacted':
      return { label: 'Đã liên hệ', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' };
    case 'completed':
      return { label: 'Đã hoàn thành', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    case 'cancelled':
      return { label: 'Đã hủy', color: 'bg-rose-100 text-rose-800 border-rose-200' };
    default:
      return { label: status, color: 'bg-slate-100 text-slate-700 border-slate-200' };
  }
}

// Cấu hình trạng thái Bảo trì (scheduled | in_progress | completed | cancelled)
export function vklGetMaintenanceStatusConfig(status: MaintenanceStatus) {
  switch (status) {
    case 'scheduled':
      return { label: 'Đã lên lịch', color: 'bg-amber-100 text-amber-800 border-amber-200' };
    case 'in_progress':
      return { label: 'Đang bảo trì', color: 'bg-orange-100 text-orange-800 border-orange-200' };
    case 'completed':
      return { label: 'Đã hoàn tất', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
    case 'cancelled':
      return { label: 'Đã hủy', color: 'bg-slate-100 text-slate-600 border-slate-200' };
  }
}

// Danh sách các khung giờ đặt sân hợp lệ (06:00 -> 22:00 theo trigger SQL)
export const VKL_TIME_SLOTS = [
  '06:00', '07:00', '08:00', '09:00', '10:00', '11:00',
  '12:00', '13:00', '14:00', '15:00', '16:00', '17:00',
  '18:00', '19:00', '20:00', '21:00', '22:00'
];
