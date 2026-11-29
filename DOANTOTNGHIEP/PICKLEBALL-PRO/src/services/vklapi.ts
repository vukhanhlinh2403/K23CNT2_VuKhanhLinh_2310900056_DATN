import {
  VklNguoiDung,
  VklSan,
  VklBangGia,
  VklBaoTriSan,
  VklLichDatSan,
  VklChiTietGiaDatSan,
  VklLichSuDatSan,
  VklChiTietDichVu,
  VklDichVu,
  VklKhuyenMai,
  VklThanhToan,
  VklInvoice,
  VklVipPackage,
  VipTierId,
  PaymentMethod,
  UserStatus,
  VklSystemSettings,
  VklAdminNotification,
  VklTuVan
} from '../types/vkltypes';

import {
  VKL_INITIAL_USERS,
  VKL_INITIAL_COURTS,
  VKL_INITIAL_PRICING,
  VKL_INITIAL_MAINTENANCE,
  VKL_INITIAL_BOOKINGS,
  VKL_INITIAL_PRICE_BREAKDOWNS,
  VKL_INITIAL_BOOKING_HISTORY,
  VKL_INITIAL_BOOKING_SERVICES,
  VKL_INITIAL_SERVICES,
  VKL_INITIAL_PROMOTIONS,
  VKL_VIP_PACKAGES,
  VKL_INITIAL_CONSULTATIONS
} from '../data/vklinitialData';
import {
  vklCalculateVoucherDiscount,
  vklConsumeVoucherCode
} from '../data/vklMonthlyVouchers';

import {
  vklGetStorage,
  vklSetStorage,
  vklGenerateBookingCode,
  vklGeneratePaymentCode,
  vklCalculateSlotPricing,
  vklGetBookingPayable,
  vklNormalizePaymentMethod
} from '../utils/vklhelpers';

export const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:5000/api';
const TOKEN_STORAGE_KEY = 'picklepro_access_token';

export function vklGetAuthToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function vklSetAuthToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Bỏ qua lỗi đọc sessionStorage
  }
}

// Trạng thái kết nối backend và thông báo lỗi đồng bộ để hiển thị cho người dùng
let vklBackendOnline = false;
let vklBackendSyncWarning = '';
let activeSyncPromise: Promise<boolean> | null = null;
const reconciledIdMap = new Map<number, number>();

function vklDispatchBackendSynced(): void {
  try {
    window.dispatchEvent(new CustomEvent('picklepro_backend_synced'));
  } catch {
    // Bỏ qua nếu không có window
  }
}

function vklSetBackendSyncWarning(message: string): void {
  vklBackendSyncWarning = message;
}

function vklGetSessionUser(): { vkl_ma_nguoi_dung?: number; vkl_vai_tro?: string } | null {
  try {
    const raw = sessionStorage.getItem('picklepro_session_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function fetchBackendJson<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<(T & { _httpStatus?: number }) | null> {
  try {
    const token = vklGetAuthToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined)
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      signal: controller.signal
    });
    clearTimeout(timer);
    const json = await res.json().catch(() => null);
    if (json && typeof json === 'object') {
      return { ...json, _httpStatus: res.status };
    }
    return { success: res.ok, _httpStatus: res.status } as unknown as T & { _httpStatus?: number };
  } catch {
    return null;
  }
}

// Cài đặt hệ thống mặc định
export const VKL_DEFAULT_SETTINGS: VklSystemSettings = {
  address: '123 Đường Láng, Đống Đa, Hà Nội',
  hotline: '0913.315.346',
  openingHours: '06:00 - 22:00',
  courtStandard: 'Tiêu chuẩn USAPA (6.1m x 13.4m)',
  bankName: 'MB Bank (Ngân Hàng Quân Đội)',
  bankAccount: '0900000000',
  accountOwner: 'PICKLEPRO SAN BAI',
  bankCode: 'MB'
};

// Chuẩn hóa giá trị DATE từ MySQL sang chuỗi YYYY-MM-DD theo múi giờ Việt Nam (+07:00)
function vklNormalizeSqlDate(raw: unknown): string {
  if (!raw) return '';
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  if (str.includes('T')) {
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      // Cộng bù +7 giờ (UTC+7) để tránh lệch ngày khi mysql2 trả về chuỗi ISO UTC
      const vnTime = new Date(parsed.getTime() + 7 * 60 * 60 * 1000);
      return vnTime.toISOString().slice(0, 10);
    }
  }
  return str.slice(0, 10);
}

// Chuẩn hóa giá trị DATETIME/TIMESTAMP từ MySQL sang chuỗi YYYY-MM-DDTHH:mm:ss theo giờ Việt Nam (+07:00)
function vklNormalizeSqlDateTime(raw: unknown): string {
  if (!raw) return '';
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(str)) {
    return str.replace(' ', 'T');
  }
  if (str.includes('T') || str.endsWith('Z')) {
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      const vnTime = new Date(parsed.getTime() + 7 * 60 * 60 * 1000);
      return vnTime.toISOString().slice(0, 19);
    }
  }
  return str;
}

// Theo dõi các mã lịch đặt tạm thời đang gửi request POST /bookings lên backend
const inFlightBookingIds = new Set<number>();

// Lưu / đọc danh sách đơn đặt cục bộ chưa được xác nhận lưu trên MySQL (tránh mất đơn khi tải lại trang)
function vklGetLocalPendingBookings(): VklLichDatSan[] {
  return vklGetStorage<VklLichDatSan[]>('local_bookings', []);
}

function vklSetLocalPendingBookings(list: VklLichDatSan[]): void {
  vklSetStorage('local_bookings', list);
}

function vklUpsertLocalPendingBooking(booking: VklLichDatSan): void {
  const list = vklGetLocalPendingBookings();
  const idx = list.findIndex(b => b.vkl_ma_lich_dat === booking.vkl_ma_lich_dat);
  if (idx !== -1) {
    list[idx] = booking;
  } else {
    list.unshift(booking);
  }
  vklSetLocalPendingBookings(list);
}

function vklRemoveLocalPendingBooking(bookingId: number): void {
  const list = vklGetLocalPendingBookings();
  const next = list.filter(b => b.vkl_ma_lich_dat !== bookingId);
  if (next.length !== list.length) {
    vklSetLocalPendingBookings(next);
  }
}

// Lưu thông tin đổi lịch cục bộ để không bị ghi đè khi backend chưa có route PUT /bookings/:id
function vklGetRescheduleOverrides(): Record<number, Partial<VklLichDatSan>> {
  return vklGetStorage<Record<number, Partial<VklLichDatSan>>>('rescheduled_overrides', {});
}

function vklSetRescheduleOverride(bookingId: number, patch: Partial<VklLichDatSan>): void {
  const map = vklGetRescheduleOverrides();
  map[bookingId] = patch;
  vklSetStorage('rescheduled_overrides', map);
}

// Chuẩn hóa và gộp dữ liệu chi tiết giá, dịch vụ đi kèm, lịch sử trạng thái từ MySQL vào bộ nhớ client
function vklMergeBookingDetailsIntoStorage(
  bookingId: number,
  priceBreakdown?: any[],
  services?: any[],
  history?: any[]
): void {
  let normalizedBreakdowns: VklChiTietGiaDatSan[] | undefined;
  let normalizedServices: VklChiTietDichVu[] | undefined;

  if (Array.isArray(priceBreakdown)) {
    normalizedBreakdowns = priceBreakdown.map(br => ({
      ...br,
      vkl_ma_chi_tiet_gia: br.vkl_ma_chi_tiet_gia ? Number(br.vkl_ma_chi_tiet_gia) : undefined,
      vkl_ma_lich_dat: Number(br.vkl_ma_lich_dat || bookingId),
      vkl_gio_bat_dau: String(br.vkl_gio_bat_dau || '').slice(0, 5),
      vkl_gio_ket_thuc: String(br.vkl_gio_ket_thuc || '').slice(0, 5),
      vkl_so_gio: Number(br.vkl_so_gio || 0),
      vkl_don_gia: Number(br.vkl_don_gia || 0),
      vkl_thanh_tien: Number(br.vkl_thanh_tien || 0)
    }));
    const allBreakdowns = vklGetStorage<VklChiTietGiaDatSan[]>('price_breakdowns', VKL_INITIAL_PRICE_BREAKDOWNS);
    const others = allBreakdowns.filter(item => Number(item.vkl_ma_lich_dat) !== bookingId);
    vklSetStorage('price_breakdowns', [...others, ...normalizedBreakdowns]);
  }

  if (Array.isArray(services)) {
    normalizedServices = services.map(sv => ({
      ...sv,
      vkl_ma_chi_tiet_dich_vu: sv.vkl_ma_chi_tiet_dich_vu ? Number(sv.vkl_ma_chi_tiet_dich_vu) : undefined,
      vkl_ma_lich_dat: Number(sv.vkl_ma_lich_dat || bookingId),
      vkl_ma_dich_vu: Number(sv.vkl_ma_dich_vu),
      vkl_so_luong: Number(sv.vkl_so_luong || 1),
      vkl_don_gia: Number(sv.vkl_don_gia || 0),
      vkl_thanh_tien: Number(sv.vkl_thanh_tien || 0),
      vkl_ngay_tao: sv.vkl_ngay_tao ? vklNormalizeSqlDateTime(sv.vkl_ngay_tao) : undefined
    }));
    const allServices = vklGetStorage<VklChiTietDichVu[]>('booking_services', VKL_INITIAL_BOOKING_SERVICES);
    const others = allServices.filter(item => Number(item.vkl_ma_lich_dat) !== bookingId);
    vklSetStorage('booking_services', [...others, ...normalizedServices]);
  }

  if (Array.isArray(history)) {
    const normalizedHistory: VklLichSuDatSan[] = history.map(h => ({
      vkl_ma_lich_su: Number(h.vkl_ma_lich_su),
      vkl_ma_lich_dat: Number(h.vkl_ma_lich_dat || bookingId),
      vkl_trang_thai_cu: h.vkl_trang_thai_cu ?? null,
      vkl_trang_thai_moi: String(h.vkl_trang_thai_moi || ''),
      vkl_nguoi_thuc_hien: String(h.vkl_nguoi_thuc_hien || 'system'),
      vkl_ghi_chu: h.vkl_ghi_chu ?? null,
      vkl_thoi_gian: vklNormalizeSqlDateTime(h.vkl_thoi_gian) || new Date().toISOString()
    }));
    const allHistory = vklGetStorage<VklLichSuDatSan[]>('booking_history', VKL_INITIAL_BOOKING_HISTORY);
    const others = allHistory.filter(item => Number(item.vkl_ma_lich_dat) !== bookingId);
    vklSetStorage('booking_history', [...normalizedHistory, ...others]);
  }

  if (normalizedBreakdowns || normalizedServices) {
    const bookings = vklGetStorage<VklLichDatSan[]>('bookings', []);
    const bIdx = bookings.findIndex(b => b.vkl_ma_lich_dat === bookingId);
    if (bIdx !== -1) {
      bookings[bIdx] = {
        ...bookings[bIdx],
        ...(normalizedBreakdowns ? { vkl_chi_tiet_gia: normalizedBreakdowns } : {}),
        ...(normalizedServices ? { vkl_dich_vu_kem: normalizedServices } : {})
      };
      vklSetStorage('bookings', bookings);
    }
  }
}

// Đồng bộ lại mã ID nội bộ sau khi Express/MySQL tạo đơn thành công và trả về ID thật
function vklReconcileCreatedBookingId(localId: number, serverBooking: any): void {
  inFlightBookingIds.delete(localId);
  const serverId = Number(serverBooking?.vkl_ma_lich_dat);
  if (!Number.isFinite(serverId) || serverId <= 0) return;

  // Lưu ánh xạ ID tạm sang ID thật trong MySQL để các màn hình đang mở không bị mất đơn
  reconciledIdMap.set(localId, serverId);

  const bookings = vklGetStorage<VklLichDatSan[]>('bookings', []);
  const bIdx = bookings.findIndex(b => b.vkl_ma_lich_dat === localId);
  const localSnap = bIdx !== -1 ? bookings[bIdx] : undefined;
  const wasPaid = localSnap?.vkl_trang_thai_thanh_toan === 'paid';
  const paidMethod = localSnap?.vkl_phuong_thuc_thanh_toan;
  const wasCancelled = localSnap?.vkl_trang_thai === 'cancelled';

  if (bIdx !== -1) {
    bookings[bIdx] = {
      ...bookings[bIdx],
      vkl_ma_lich_dat: serverId,
      vkl_ma_dat_san: serverBooking.vkl_ma_dat_san || bookings[bIdx].vkl_ma_dat_san,
      vkl_ma_nguoi_dung:
        serverBooking.vkl_ma_nguoi_dung !== undefined && serverBooking.vkl_ma_nguoi_dung !== null
          ? Number(serverBooking.vkl_ma_nguoi_dung)
          : bookings[bIdx].vkl_ma_nguoi_dung,
      vkl_tong_tien: serverBooking.vkl_tong_tien !== undefined ? Number(serverBooking.vkl_tong_tien) : bookings[bIdx].vkl_tong_tien,
      vkl_tien_giam: serverBooking.vkl_tien_giam !== undefined ? Number(serverBooking.vkl_tien_giam) : bookings[bIdx].vkl_tien_giam,
      vkl_tien_dich_vu: serverBooking.vkl_tien_dich_vu !== undefined ? Number(serverBooking.vkl_tien_dich_vu) : bookings[bIdx].vkl_tien_dich_vu,
      vkl_tong_thanh_toan: serverBooking.vkl_tong_thanh_toan !== undefined ? Number(serverBooking.vkl_tong_thanh_toan) : bookings[bIdx].vkl_tong_thanh_toan
    };
    vklSetStorage('bookings', bookings);
  }

  // Đã lưu thành công trên MySQL nên xóa khỏi danh sách chờ đồng bộ cục bộ
  vklRemoveLocalPendingBooking(localId);

  if (serverId !== localId) {
    const bookingServices = vklGetStorage<VklChiTietDichVu[]>('booking_services', []);
    vklSetStorage(
      'booking_services',
      bookingServices.map(s => (s.vkl_ma_lich_dat === localId ? { ...s, vkl_ma_lich_dat: serverId } : s))
    );

    const breakdowns = vklGetStorage<VklChiTietGiaDatSan[]>('price_breakdowns', []);
    vklSetStorage(
      'price_breakdowns',
      breakdowns.map(br => (br.vkl_ma_lich_dat === localId ? { ...br, vkl_ma_lich_dat: serverId } : br))
    );

    const history = vklGetStorage<VklLichSuDatSan[]>('booking_history', []);
    vklSetStorage(
      'booking_history',
      history.map(h => (h.vkl_ma_lich_dat === localId ? { ...h, vkl_ma_lich_dat: serverId } : h))
    );

    const payments = vklGetStorage<VklThanhToan[]>('payments', []);
    vklSetStorage(
      'payments',
      payments.map(p => (p.vkl_ma_lich_dat === localId ? { ...p, vkl_ma_lich_dat: serverId } : p))
    );

    const overrides = vklGetRescheduleOverrides();
    if (overrides[localId]) {
      overrides[serverId] = overrides[localId];
      delete overrides[localId];
      vklSetStorage('rescheduled_overrides', overrides);
    }
  }

  // Cập nhật ngay chi tiết giá & dịch vụ từ phản hồi POST /bookings nếu có
  vklMergeBookingDetailsIntoStorage(
    serverId,
    serverBooking.priceBreakdown,
    serverBooking.services,
    serverBooking.history
  );

  // Nếu người dùng đã bấm thanh toán ngay lúc tạo đơn (trước khi nhận ID thật), gửi lại yêu cầu thanh toán với serverId
  if (wasPaid && vklGetAuthToken()) {
    void fetchBackendJson('/payments', {
      method: 'POST',
      body: JSON.stringify({
        vkl_ma_lich_dat: serverId,
        vkl_phuong_thuc: vklNormalizePaymentMethod(paidMethod),
        vkl_noi_dung: `Thanh toán lịch đặt ${serverBooking.vkl_ma_dat_san || localSnap?.vkl_ma_dat_san || serverId}`
      })
    });
  }

  // Nếu đơn bị hủy trong lúc đang đồng bộ ID, gọi đúng route hủy theo vai trò
  if (wasCancelled && vklGetAuthToken()) {
    const sessionUser = vklGetSessionUser();
    const cancelPath = sessionUser?.vkl_vai_tro === 'admin' ? `/bookings/${serverId}/status` : `/bookings/${serverId}/cancel`;
    const cancelMethod = sessionUser?.vkl_vai_tro === 'admin' ? 'PUT' : 'PATCH';
    void fetchBackendJson(cancelPath, {
      method: cancelMethod,
      ...(cancelMethod === 'PUT' ? { body: JSON.stringify({ vkl_trang_thai: 'cancelled' }) } : {})
    });
  }

  // Tải bổ sung lịch sử vkl_lich_su_dat_san do trigger MySQL vừa tạo
  if (!Array.isArray(serverBooking.history) && vklGetAuthToken()) {
    void fetchBackendJson<any>(`/bookings/${serverId}`).then(detailRes => {
      if (detailRes?.success && detailRes.data) {
        vklMergeBookingDetailsIntoStorage(
          serverId,
          detailRes.data.priceBreakdown,
          detailRes.data.services,
          detailRes.data.history
        );
        vklDispatchBackendSynced();
      }
    });
  }

  vklSetBackendSyncWarning('');
  vklDispatchBackendSynced();
}

// Thông báo hệ thống khởi tạo khớp dữ liệu mẫu trong CSDL mới
export const VKL_INITIAL_ADMIN_NOTIFICATIONS: VklAdminNotification[] = [
  {
    id: 1,
    type: 'new_booking',
    title: 'Đơn đặt sân mới #PP20261205001',
    desc: 'Nguyễn Văn An (0912345678) vừa đặt PicklePro Sân 1 (08:00 - 09:00)',
    time: '5 phút trước',
    timestamp: Date.now() - 5 * 60 * 1000,
    isUnread: true,
    bookingId: 1,
    customerName: 'Nguyễn Văn An',
    courtName: 'PicklePro Sân 1',
    amount: 100000
  },
  {
    id: 2,
    type: 'payment',
    title: 'Thanh toán trực tuyến VietQR',
    desc: 'Phạm Thị Dung đã thanh toán cho đơn #PP20261205004 qua VietQR',
    time: '25 phút trước',
    timestamp: Date.now() - 25 * 60 * 1000,
    isUnread: true,
    bookingId: 4,
    customerName: 'Phạm Thị Dung',
    courtName: 'PicklePro Sân 4',
    amount: 90000
  },
  {
    id: 3,
    type: 'consultation',
    title: 'Yêu cầu tư vấn mới #TV001',
    desc: 'Nguyễn Văn An (0912345678) gửi yêu cầu: Tư vấn đặt sân',
    time: '1 giờ trước',
    timestamp: Date.now() - 60 * 60 * 1000,
    isUnread: true,
    consultationId: 1,
    customerName: 'Nguyễn Văn An'
  }
];

// Khởi tạo toàn bộ 12 bảng dữ liệu chuẩn vkl_pickleballpro_db
function initializeStorage() {
  const SQL_SEED_VERSION_KEY = 'picklepro_sql_seed_v5';
  const needsSqlSeedUpgrade = !localStorage.getItem(SQL_SEED_VERSION_KEY);

  // 10 giao dịch thanh toán khớp bảng vkl_thanh_toan trong file SQL mới
  const initialPayments: VklThanhToan[] = [
    {
      vkl_ma_thanh_toan: 1,
      vkl_ma_giao_dich: 'TXN-PP-0001',
      vkl_ma_lich_dat: 1,
      vkl_phuong_thuc: 'vietqr',
      vkl_so_tien: 100000,
      vkl_trang_thai: 'paid',
      vkl_ma_tham_chieu_ngan_hang: 'BANKREF0001',
      vkl_noi_dung: 'Thanh toán đơn PP20261205001',
      vkl_thoi_gian_thanh_toan: '2026-11-20T08:15:00',
      vkl_ngay_tao: '2026-11-20T08:15:00'
    },
    {
      vkl_ma_thanh_toan: 2,
      vkl_ma_giao_dich: 'TXN-PP-0002',
      vkl_ma_lich_dat: 2,
      vkl_phuong_thuc: 'bank_transfer',
      vkl_so_tien: 90000,
      vkl_trang_thai: 'paid',
      vkl_ma_tham_chieu_ngan_hang: 'BANKREF0002',
      vkl_noi_dung: 'Thanh toán đơn PP20261205002',
      vkl_thoi_gian_thanh_toan: '2026-11-20T09:10:00',
      vkl_ngay_tao: '2026-11-20T09:10:00'
    },
    {
      vkl_ma_thanh_toan: 3,
      vkl_ma_giao_dich: 'TXN-PP-0003',
      vkl_ma_lich_dat: 3,
      vkl_phuong_thuc: 'cash',
      vkl_so_tien: 100000,
      vkl_trang_thai: 'paid',
      vkl_ma_tham_chieu_ngan_hang: null,
      vkl_noi_dung: 'Thu tiền tại quầy đơn PP20261205003',
      vkl_thoi_gian_thanh_toan: '2026-11-21T07:55:00',
      vkl_ngay_tao: '2026-11-21T07:55:00'
    },
    {
      vkl_ma_thanh_toan: 4,
      vkl_ma_giao_dich: 'TXN-PP-0004',
      vkl_ma_lich_dat: 4,
      vkl_phuong_thuc: 'vietqr',
      vkl_so_tien: 90000,
      vkl_trang_thai: 'paid',
      vkl_ma_tham_chieu_ngan_hang: 'BANKREF0004',
      vkl_noi_dung: 'Thanh toán đơn PP20261205004',
      vkl_thoi_gian_thanh_toan: '2026-11-21T10:20:00',
      vkl_ngay_tao: '2026-11-21T10:20:00'
    },
    {
      vkl_ma_thanh_toan: 5,
      vkl_ma_giao_dich: 'TXN-PP-0005',
      vkl_ma_lich_dat: 5,
      vkl_phuong_thuc: 'vietqr',
      vkl_so_tien: 110000,
      vkl_trang_thai: 'pending',
      vkl_ma_tham_chieu_ngan_hang: null,
      vkl_noi_dung: 'Chờ thanh toán đơn PP20261205005',
      vkl_thoi_gian_thanh_toan: null,
      vkl_ngay_tao: '2026-11-22T07:30:00'
    },
    {
      vkl_ma_thanh_toan: 6,
      vkl_ma_giao_dich: 'TXN-PP-0006',
      vkl_ma_lich_dat: 6,
      vkl_phuong_thuc: 'cash',
      vkl_so_tien: 95000,
      vkl_trang_thai: 'paid',
      vkl_ma_tham_chieu_ngan_hang: null,
      vkl_noi_dung: 'Thu tiền tại quầy đơn PP20261205006',
      vkl_thoi_gian_thanh_toan: '2026-11-22T08:05:00',
      vkl_ngay_tao: '2026-11-22T08:05:00'
    },
    {
      vkl_ma_thanh_toan: 7,
      vkl_ma_giao_dich: 'TXN-PP-0007',
      vkl_ma_lich_dat: 7,
      vkl_phuong_thuc: 'vietqr',
      vkl_so_tien: 95000,
      vkl_trang_thai: 'refunded',
      vkl_ma_tham_chieu_ngan_hang: 'BANKREF0007',
      vkl_noi_dung: 'Hoàn tiền đơn PP20261205007',
      vkl_thoi_gian_thanh_toan: '2026-11-22T11:30:00',
      vkl_ngay_tao: '2026-11-22T11:30:00'
    },
    {
      vkl_ma_thanh_toan: 8,
      vkl_ma_giao_dich: 'TXN-PP-0008',
      vkl_ma_lich_dat: 8,
      vkl_phuong_thuc: 'bank_transfer',
      vkl_so_tien: 100000,
      vkl_trang_thai: 'paid',
      vkl_ma_tham_chieu_ngan_hang: 'BANKREF0008',
      vkl_noi_dung: 'Thanh toán đơn PP20261205008',
      vkl_thoi_gian_thanh_toan: '2026-11-23T13:40:00',
      vkl_ngay_tao: '2026-11-23T13:40:00'
    },
    {
      vkl_ma_thanh_toan: 9,
      vkl_ma_giao_dich: 'TXN-PP-0009',
      vkl_ma_lich_dat: 9,
      vkl_phuong_thuc: 'vietqr',
      vkl_so_tien: 100000,
      vkl_trang_thai: 'failed',
      vkl_ma_tham_chieu_ngan_hang: null,
      vkl_noi_dung: 'Giao dịch thất bại đơn PP20261205009',
      vkl_thoi_gian_thanh_toan: null,
      vkl_ngay_tao: '2026-11-23T15:00:00'
    },
    {
      vkl_ma_thanh_toan: 10,
      vkl_ma_giao_dich: 'TXN-PP-0010',
      vkl_ma_lich_dat: 10,
      vkl_phuong_thuc: 'cash',
      vkl_so_tien: 105000,
      vkl_trang_thai: 'paid',
      vkl_ma_tham_chieu_ngan_hang: null,
      vkl_noi_dung: 'Thu tiền tại quầy đơn PP20261205010',
      vkl_thoi_gian_thanh_toan: '2026-11-24T08:00:00',
      vkl_ngay_tao: '2026-11-24T08:00:00'
    }
  ];

  if (!localStorage.getItem('picklepro_settings') || needsSqlSeedUpgrade) {
    vklSetStorage('settings', VKL_DEFAULT_SETTINGS);
  }
  if (!localStorage.getItem('picklepro_admin_notifications') || needsSqlSeedUpgrade) {
    vklSetStorage('admin_notifications', VKL_INITIAL_ADMIN_NOTIFICATIONS);
  }
  if (!localStorage.getItem('picklepro_pricing') || needsSqlSeedUpgrade) {
    vklSetStorage('pricing', VKL_INITIAL_PRICING);
  }
  if (!localStorage.getItem('picklepro_maintenance') || needsSqlSeedUpgrade) {
    vklSetStorage('maintenance', VKL_INITIAL_MAINTENANCE);
  }
  if (!localStorage.getItem('picklepro_users') || needsSqlSeedUpgrade) {
    const existingUsers = vklGetStorage<VklNguoiDung[]>('users', []);
    const mergedUsers = [...VKL_INITIAL_USERS];
    let nextUid = mergedUsers.reduce((m, u) => Math.max(m, u.vkl_ma_nguoi_dung), 0) + 1;
    existingUsers.forEach(eu => {
      if (!mergedUsers.some(u => u.vkl_email.toLowerCase() === eu.vkl_email.toLowerCase())) {
        const uid = mergedUsers.some(u => u.vkl_ma_nguoi_dung === eu.vkl_ma_nguoi_dung) ? nextUid++ : eu.vkl_ma_nguoi_dung;
        mergedUsers.push({ ...eu, vkl_ma_nguoi_dung: uid });
      }
    });
    vklSetStorage('users', mergedUsers);
  }
  if (!localStorage.getItem('picklepro_courts') || needsSqlSeedUpgrade) {
    vklSetStorage('courts', VKL_INITIAL_COURTS);
  }
  if (!localStorage.getItem('picklepro_bookings') || needsSqlSeedUpgrade) {
    const existingBookings = vklGetStorage<VklLichDatSan[]>('bookings', []);
    // Loại bỏ các đơn mẫu cũ trước đây khi nâng cấp lên 10 đơn mới trong CSDL
    const customBookings = existingBookings
      .filter(b => !b.vkl_ma_dat_san.startsWith('PP-DEMO-') && !/^PP202612050(0[1-9]|10)$/.test(b.vkl_ma_dat_san))
      .map(b => ({
        ...b,
        vkl_tien_giam: b.vkl_tien_giam ?? (b as any).vkl_giam_gia ?? 0,
        vkl_tien_dich_vu: b.vkl_tien_dich_vu ?? 0,
        vkl_tong_thanh_toan: b.vkl_tong_thanh_toan ?? b.vkl_tong_tien,
        vkl_phuong_thuc_thanh_toan: vklNormalizePaymentMethod(b.vkl_phuong_thuc_thanh_toan)
      }));
    const usedIds = new Set(VKL_INITIAL_BOOKINGS.map(b => b.vkl_ma_lich_dat));
    let nextBid = Math.max(...Array.from(usedIds), 0) + 1;
    const safeCustomBookings = customBookings.map(b => {
      if (usedIds.has(b.vkl_ma_lich_dat)) {
        const newId = nextBid++;
        usedIds.add(newId);
        return { ...b, vkl_ma_lich_dat: newId };
      }
      usedIds.add(b.vkl_ma_lich_dat);
      return b;
    });
    vklSetStorage('bookings', [...safeCustomBookings, ...VKL_INITIAL_BOOKINGS]);
  }
  if (!localStorage.getItem('picklepro_price_breakdowns') || needsSqlSeedUpgrade) {
    vklSetStorage('price_breakdowns', VKL_INITIAL_PRICE_BREAKDOWNS);
  }
  if (!localStorage.getItem('picklepro_booking_history') || needsSqlSeedUpgrade) {
    vklSetStorage('booking_history', VKL_INITIAL_BOOKING_HISTORY);
  }
  if (!localStorage.getItem('picklepro_booking_services') || needsSqlSeedUpgrade) {
    vklSetStorage('booking_services', VKL_INITIAL_BOOKING_SERVICES);
  }
  if (!localStorage.getItem('picklepro_services') || needsSqlSeedUpgrade) {
    vklSetStorage('services', VKL_INITIAL_SERVICES);
  }
  if (!localStorage.getItem('picklepro_promotions') || needsSqlSeedUpgrade) {
    vklSetStorage('promotions', VKL_INITIAL_PROMOTIONS);
  }
  if (!localStorage.getItem('picklepro_consultations') || needsSqlSeedUpgrade) {
    const existingConsultations = vklGetStorage<any[]>('consultations', []);
    const customConsultations: VklTuVan[] = existingConsultations
      .filter(c => {
        const code = c.vkl_ma_yeu_cau || c.vkl_ma_dinh_danh || '';
        return code && !/^TV0(0[1-9]|10)$/.test(code);
      })
      .map(c => ({
        vkl_ma_tu_van: c.vkl_ma_tu_van,
        vkl_ma_yeu_cau: c.vkl_ma_yeu_cau || c.vkl_ma_dinh_danh,
        vkl_ma_nguoi_dung: c.vkl_ma_nguoi_dung ?? null,
        vkl_ho_ten: c.vkl_ho_ten,
        vkl_email: c.vkl_email || null,
        vkl_so_dien_thoai: c.vkl_so_dien_thoai,
        vkl_chu_de: c.vkl_chu_de || c.vkl_dich_vu || 'Tư vấn dịch vụ',
        vkl_noi_dung: c.vkl_noi_dung || c.vkl_ghi_chu_nhu_cau || '',
        vkl_trang_thai: (['new', 'processing', 'contacted', 'completed', 'cancelled'].includes(c.vkl_trang_thai)
          ? c.vkl_trang_thai
          : c.vkl_trang_thai === 'confirmed'
            ? 'contacted'
            : 'new'),
        vkl_phan_hoi: c.vkl_phan_hoi || c.vkl_ghi_chu_admin || null,
        vkl_ngay_tao: c.vkl_ngay_tao || new Date().toISOString()
      }));
    const usedCids = new Set(VKL_INITIAL_CONSULTATIONS.map(c => c.vkl_ma_tu_van));
    let nextCid = Math.max(...Array.from(usedCids), 0) + 1;
    const safeCustom = customConsultations.map(c => {
      if (usedCids.has(c.vkl_ma_tu_van)) {
        const nid = nextCid++;
        usedCids.add(nid);
        return { ...c, vkl_ma_tu_van: nid };
      }
      usedCids.add(c.vkl_ma_tu_van);
      return c;
    });
    vklSetStorage('consultations', [...safeCustom, ...VKL_INITIAL_CONSULTATIONS]);
  }
  if (!localStorage.getItem('picklepro_payments') || needsSqlSeedUpgrade) {
    vklSetStorage('payments', initialPayments);
  }

  // Dọn dẹp các bảng đã xóa trong CSDL 12 bảng
  if (needsSqlSeedUpgrade) {
    localStorage.removeItem('picklepro_notes');
    localStorage.removeItem('picklepro_invoices');
    localStorage.setItem(SQL_SEED_VERSION_KEY, '1');
  }
}

initializeStorage();

export const vklApi = {
  // Các hàm hỗ trợ kiểm tra trạng thái kết nối CSDL & ánh xạ ID đơn đặt sân
  isBackendOnline: (): boolean => vklBackendOnline,
  getBackendSyncWarning: (): string => vklBackendSyncWarning,
  clearBackendSyncWarning: (): void => {
    vklBackendSyncWarning = '';
  },
  resolveBookingId: (id: number): number => {
    let curr = id;
    const visited = new Set<number>();
    while (reconciledIdMap.has(curr) && !visited.has(curr)) {
      visited.add(curr);
      curr = reconciledIdMap.get(curr)!;
    }
    return curr;
  },

  // Kiểm tra token hiện tại còn hợp lệ với Express backend không
  verifyBackendSession: async (): Promise<{ valid: boolean; expired: boolean; user?: any }> => {
    const token = vklGetAuthToken();
    if (!token) return { valid: false, expired: false };
    const health = await fetchBackendJson<any>('/health');
    if (!health || health.status !== 'online') {
      vklBackendOnline = false;
      return { valid: false, expired: false };
    }
    vklBackendOnline = true;
    const meRes = await fetchBackendJson<any>('/auth/me');
    if (meRes?._httpStatus === 401) {
      vklSetAuthToken(null);
      vklSetBackendSyncWarning('Phiên đăng nhập CSDL đã hết hạn (hoặc server vừa khởi động lại). Vui lòng đăng nhập lại để đồng bộ dữ liệu MySQL.');
      vklDispatchBackendSynced();
      return { valid: false, expired: true };
    }
    if (meRes?.success && meRes.data) {
      return { valid: true, expired: false, user: meRes.data };
    }
    return { valid: false, expired: false };
  },

  // Tải chi tiết giá, dịch vụ đi kèm & lịch sử thay đổi (vkl_lich_su_dat_san) của 1 đơn từ MySQL
  fetchBookingDetailFromBackend: async (bookingId: number): Promise<boolean> => {
    const token = vklGetAuthToken();
    if (!token) return false;
    const targetId = vklApi.resolveBookingId(bookingId);
    // Nếu đơn đang nằm trong danh sách chỉ lưu cục bộ (chưa tồn tại trên MySQL), bỏ qua để tránh lỗi 404
    const isLocalOnly = vklGetLocalPendingBookings().some(
      p => p.vkl_ma_lich_dat === targetId || p.vkl_ma_lich_dat === bookingId
    );
    if (isLocalOnly) return false;

    const res = await fetchBackendJson<any>(`/bookings/${targetId}`);
    if (res?._httpStatus === 401) {
      vklSetAuthToken(null);
      vklSetBackendSyncWarning('Phiên đăng nhập CSDL đã hết hạn. Vui lòng đăng nhập lại để xem lịch sử từ MySQL.');
      vklDispatchBackendSynced();
      return false;
    }
    if (!res?.success || !res.data) return false;

    const serverRow = res.data.booking;
    if (serverRow) {
      const existingLocalBookings = vklGetStorage<VklLichDatSan[]>('bookings', []);
      const idx = existingLocalBookings.findIndex(b => b.vkl_ma_lich_dat === targetId);
      const prevLocal = idx !== -1 ? existingLocalBookings[idx] : undefined;
      const override = vklGetRescheduleOverrides()[targetId];
      const normalizedRow: VklLichDatSan = {
        ...prevLocal,
        ...serverRow,
        vkl_ma_lich_dat: Number(serverRow.vkl_ma_lich_dat || targetId),
        vkl_ma_nguoi_dung:
          serverRow.vkl_ma_nguoi_dung !== null && serverRow.vkl_ma_nguoi_dung !== undefined
            ? Number(serverRow.vkl_ma_nguoi_dung)
            : null,
        vkl_ma_san: Number(serverRow.vkl_ma_san),
        vkl_tong_gio: Number(serverRow.vkl_tong_gio),
        vkl_gia_moi_gio: Number(serverRow.vkl_gia_moi_gio),
        vkl_tong_tien: Number(serverRow.vkl_tong_tien),
        vkl_tien_giam: Number(serverRow.vkl_tien_giam || 0),
        vkl_tien_dich_vu: Number(serverRow.vkl_tien_dich_vu || 0),
        vkl_tong_thanh_toan: Number(serverRow.vkl_tong_thanh_toan ?? serverRow.vkl_tong_tien),
        vkl_ngay_dat: vklNormalizeSqlDate(serverRow.vkl_ngay_dat),
        vkl_gio_bat_dau: String(serverRow.vkl_gio_bat_dau).slice(0, 5),
        vkl_gio_ket_thuc: String(serverRow.vkl_gio_ket_thuc).slice(0, 5),
        vkl_phuong_thuc_thanh_toan: prevLocal?.vkl_phuong_thuc_thanh_toan ?? vklNormalizePaymentMethod(serverRow.vkl_phuong_thuc_thanh_toan),
        vkl_ngay_tao: serverRow.vkl_ngay_tao ? vklNormalizeSqlDateTime(serverRow.vkl_ngay_tao) : prevLocal?.vkl_ngay_tao,
        vkl_qua_tang: prevLocal?.vkl_qua_tang,
        vkl_doi_lich_tam: prevLocal?.vkl_doi_lich_tam,
        ...(override || {})
      };
      if (idx !== -1) {
        existingLocalBookings[idx] = normalizedRow;
      } else {
        existingLocalBookings.unshift(normalizedRow);
      }
      vklSetStorage('bookings', existingLocalBookings);
    }

    vklMergeBookingDetailsIntoStorage(
      targetId,
      res.data.priceBreakdown,
      res.data.services,
      res.data.history
    );
    vklDispatchBackendSynced();
    return true;
  },

  // Lấy danh sách khung giờ đã đặt & bảo trì trực tiếp từ MySQL cho toàn bộ sân theo ngày (bao gồm mọi tài khoản)
  fetchCourtSlotsForDate: async (
    courtIds: number[],
    date: string
  ): Promise<
    Record<
      number,
      {
        bookedSlots: Array<{ start: string; end: string; status: string }>;
        maintenanceSlots: Array<{ id: number; title: string; startDateTime: string; endDateTime: string }>;
      }
    >
  > => {
    const result: Record<
      number,
      {
        bookedSlots: Array<{ start: string; end: string; status: string }>;
        maintenanceSlots: Array<{ id: number; title: string; startDateTime: string; endDateTime: string }>;
      }
    > = {};
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || courtIds.length === 0) {
      return result;
    }
    if (!vklBackendOnline) {
      const health = await fetchBackendJson<any>('/health');
      if (!health || health.status !== 'online') {
        return result;
      }
      vklBackendOnline = true;
    }

    const responses = await Promise.all(
      courtIds.map(id => fetchBackendJson<any>(`/bookings/check-slots?courtId=${id}&date=${encodeURIComponent(date)}`))
    );

    responses.forEach((res, idx) => {
      const cid = courtIds[idx];
      if (!res?.success) return;
      const bookedSlots = Array.isArray(res.bookedSlots)
        ? res.bookedSlots.map((s: any) => ({
            start: String(s.vkl_gio_bat_dau || '').slice(0, 5),
            end: String(s.vkl_gio_ket_thuc || '').slice(0, 5),
            status: String(s.vkl_trang_thai || 'confirmed')
          }))
        : [];
      const maintenanceSlots = Array.isArray(res.maintenanceSlots)
        ? res.maintenanceSlots.map((m: any) => ({
            id: Number(m.vkl_ma_bao_tri || 0),
            title: String(m.vkl_tieu_de || 'Bảo trì sân'),
            startDateTime: vklNormalizeSqlDateTime(m.vkl_thoi_gian_bat_dau).replace('T', ' '),
            endDateTime: vklNormalizeSqlDateTime(m.vkl_thoi_gian_ket_thuc).replace('T', ' ')
          }))
        : [];
      result[cid] = { bookedSlots, maintenanceSlots };
    });

    return result;
  },

  // ĐỒNG BỘ DỮ LIỆU TỪ EXPRESS BACKEND (KHI SERVER ĐANG CHẠY)
  syncWithBackend: async (): Promise<boolean> => {
    if (activeSyncPromise) return activeSyncPromise;
    activeSyncPromise = (async () => {
    try {
      const health = await fetchBackendJson<any>('/health');
      if (!health || health.status !== 'online') {
        vklBackendOnline = false;
        return false;
      }
      vklBackendOnline = true;

      const [courtsRes, servicesRes, promosRes, maintRes] = await Promise.all([
        fetchBackendJson<any>('/courts'),
        fetchBackendJson<any>('/services?all=true'),
        fetchBackendJson<any>('/promotions?all=true'),
        fetchBackendJson<any>('/courts/maintenance')
      ]);

      if (courtsRes?.success && Array.isArray(courtsRes.data)) {
        const localCourts = vklGetStorage<VklSan[]>('courts', VKL_INITIAL_COURTS);
        const mergedCourts: VklSan[] = courtsRes.data.map((c: any) => {
          const localMatch = localCourts.find(lc => lc.vkl_ma_san === Number(c.vkl_ma_san));
          return {
            ...localMatch,
            ...c,
            vkl_ma_san: Number(c.vkl_ma_san),
            vkl_so_san: Number(c.vkl_so_san)
          };
        });
        vklSetStorage('courts', mergedCourts);
        if (Array.isArray(courtsRes.pricing) && courtsRes.pricing.length > 0) {
          vklSetStorage('pricing', courtsRes.pricing.map((p: any) => ({
            ...p,
            vkl_ma_bang_gia: Number(p.vkl_ma_bang_gia),
            vkl_gia_moi_gio: Number(p.vkl_gia_moi_gio)
          })));
        }
      }

      if (servicesRes?.success && Array.isArray(servicesRes.data)) {
        vklSetStorage('services', servicesRes.data.map((s: any) => ({
          ...s,
          vkl_ma_dich_vu: Number(s.vkl_ma_dich_vu),
          vkl_don_gia: Number(s.vkl_don_gia)
        })));
      }

      if (promosRes?.success && Array.isArray(promosRes.data)) {
        vklSetStorage('promotions', promosRes.data.map((p: any) => ({
          ...p,
          vkl_ma_khuyen_mai: Number(p.vkl_ma_khuyen_mai),
          vkl_gia_tri: Number(p.vkl_gia_tri),
          vkl_don_toi_thieu: Number(p.vkl_don_toi_thieu || 0),
          vkl_giam_toi_da: p.vkl_giam_toi_da !== null && p.vkl_giam_toi_da !== undefined ? Number(p.vkl_giam_toi_da) : null,
          vkl_so_luong: p.vkl_so_luong !== null && p.vkl_so_luong !== undefined ? Number(p.vkl_so_luong) : null,
          vkl_da_su_dung: Number(p.vkl_da_su_dung || 0),
          vkl_ngay_bat_dau: vklNormalizeSqlDate(p.vkl_ngay_bat_dau),
          vkl_ngay_ket_thuc: vklNormalizeSqlDate(p.vkl_ngay_ket_thuc)
        })));
      }

      if (maintRes?.success && Array.isArray(maintRes.data)) {
        vklSetStorage('maintenance', maintRes.data.map((m: any) => ({
          ...m,
          vkl_ma_bao_tri: Number(m.vkl_ma_bao_tri),
          vkl_ma_san: Number(m.vkl_ma_san),
          vkl_thoi_gian_bat_dau: vklNormalizeSqlDateTime(m.vkl_thoi_gian_bat_dau).replace('T', ' '),
          vkl_thoi_gian_ket_thuc: vklNormalizeSqlDateTime(m.vkl_thoi_gian_ket_thuc).replace('T', ' ')
        })));
      }

      const token = vklGetAuthToken();
      if (token) {
        const sessionUser = vklGetSessionUser();
        const isAdminSession = sessionUser?.vkl_vai_tro === 'admin';

        // Chỉ Admin mới gọi các route /users, /payments, /consultations để tránh lỗi 403 khi khách hàng đăng nhập
        const [bookingsRes, invoicesRes, usersRes, paymentsRes, consultRes] = await Promise.all([
          fetchBackendJson<any>('/bookings'),
          fetchBackendJson<any>('/invoices'),
          isAdminSession ? fetchBackendJson<any>('/users') : Promise.resolve(null),
          isAdminSession ? fetchBackendJson<any>('/payments') : Promise.resolve(null),
          isAdminSession ? fetchBackendJson<any>('/consultations') : Promise.resolve(null)
        ]);

        // Nếu server trả về 401 (token hết hạn hoặc backend vừa khởi động lại), xóa token cũ và báo người dùng
        if (bookingsRes?._httpStatus === 401) {
          vklSetAuthToken(null);
          vklSetBackendSyncWarning('Phiên đăng nhập CSDL đã hết hạn (hoặc server vừa khởi động lại). Vui lòng đăng nhập lại để đồng bộ lịch sử từ MySQL.');
          vklDispatchBackendSynced();
          return false;
        }

        // Lưu bản đồ phương thức thanh toán từ bảng vkl_thanh_toan (hoặc /invoices cho khách hàng)
        const paymentMethodMap = new Map<number, PaymentMethod>();
        const paymentSourceRows =
          paymentsRes?.success && Array.isArray(paymentsRes.data)
            ? paymentsRes.data
            : invoicesRes?.success && Array.isArray(invoicesRes.data)
              ? invoicesRes.data
              : null;

        if (paymentSourceRows) {
          const normalizedPayments = paymentSourceRows.map((p: any) => {
            const normMethod = vklNormalizePaymentMethod(p.vkl_phuong_thuc);
            const bookingId = Number(p.vkl_ma_lich_dat);
            if (bookingId > 0 && !paymentMethodMap.has(bookingId)) {
              paymentMethodMap.set(bookingId, normMethod);
            }
            return {
              ...p,
              vkl_ma_thanh_toan: Number(p.vkl_ma_thanh_toan),
              vkl_ma_lich_dat: bookingId,
              vkl_phuong_thuc: normMethod,
              vkl_so_tien: Number(p.vkl_so_tien ?? p.vkl_tong_tien ?? 0),
              vkl_thoi_gian_thanh_toan: p.vkl_thoi_gian_thanh_toan ? vklNormalizeSqlDateTime(p.vkl_thoi_gian_thanh_toan) : null,
              vkl_ngay_tao: vklNormalizeSqlDateTime(p.vkl_ngay_tao) || new Date().toISOString()
            };
          });
          vklSetStorage('payments', normalizedPayments);
        }

        if (bookingsRes?.success && Array.isArray(bookingsRes.data)) {
          vklSetBackendSyncWarning('');
          const existingLocalBookings = vklGetStorage<VklLichDatSan[]>('bookings', []);
          const pendingLocalBookings = vklGetLocalPendingBookings();
          const rescheduleOverrides = vklGetRescheduleOverrides();
          const sessionUser = vklGetSessionUser();
          const isAdminSession = sessionUser?.vkl_vai_tro === 'admin';
          const sessionUserId = sessionUser?.vkl_ma_nguoi_dung ? Number(sessionUser.vkl_ma_nguoi_dung) : null;

          // Chuẩn hóa dữ liệu lịch đặt từ MySQL và giữ lại các trường hiển thị tạm thời ở client
          const serverBookings: VklLichDatSan[] = bookingsRes.data.map((b: any) => {
            const bookingId = Number(b.vkl_ma_lich_dat);
            const prevLocal = existingLocalBookings.find(
              lb => lb.vkl_ma_lich_dat === bookingId || (b.vkl_ma_dat_san && lb.vkl_ma_dat_san === b.vkl_ma_dat_san)
            );
            const override = rescheduleOverrides[bookingId];
            const resolvedMethod = paymentMethodMap.get(bookingId) ?? vklNormalizePaymentMethod(b.vkl_phuong_thuc_thanh_toan);

            const normalized: VklLichDatSan = {
              ...b,
              vkl_ma_lich_dat: bookingId,
              vkl_ma_nguoi_dung:
                b.vkl_ma_nguoi_dung !== null && b.vkl_ma_nguoi_dung !== undefined
                  ? Number(b.vkl_ma_nguoi_dung)
                  : null,
              vkl_ma_san: Number(b.vkl_ma_san),
              vkl_tong_gio: Number(b.vkl_tong_gio),
              vkl_gia_moi_gio: Number(b.vkl_gia_moi_gio),
              vkl_tong_tien: Number(b.vkl_tong_tien),
              vkl_tien_giam: Number(b.vkl_tien_giam || 0),
              vkl_tien_dich_vu: Number(b.vkl_tien_dich_vu || 0),
              vkl_tong_thanh_toan: Number(b.vkl_tong_thanh_toan ?? b.vkl_tong_tien),
              vkl_ngay_dat: vklNormalizeSqlDate(b.vkl_ngay_dat),
              vkl_gio_bat_dau: String(b.vkl_gio_bat_dau).slice(0, 5),
              vkl_gio_ket_thuc: String(b.vkl_gio_ket_thuc).slice(0, 5),
              vkl_phuong_thuc_thanh_toan: resolvedMethod,
              vkl_ngay_tao: b.vkl_ngay_tao ? vklNormalizeSqlDateTime(b.vkl_ngay_tao) : undefined,
              vkl_qua_tang: prevLocal?.vkl_qua_tang,
              vkl_ma_khuyen_mai_code: b.vkl_ma_khuyen_mai_code ?? prevLocal?.vkl_ma_khuyen_mai_code ?? null,
              vkl_doi_lich_tam: prevLocal?.vkl_doi_lich_tam,
              vkl_dich_vu_kem: prevLocal?.vkl_dich_vu_kem,
              vkl_chi_tiet_gia: prevLocal?.vkl_chi_tiet_gia
            };

            return override ? { ...normalized, ...override } : normalized;
          });

          // Giữ lại các đơn đặt vừa tạo ở client chưa có trên MySQL
          const remainingPending: VklLichDatSan[] = [];
          const usedIds = new Set(serverBookings.map(sb => sb.vkl_ma_lich_dat));
          let nextTempId = serverBookings.reduce((max, sb) => Math.max(max, sb.vkl_ma_lich_dat), 0) + 1;

          pendingLocalBookings.forEach(lb => {
            const alreadyOnServer = serverBookings.some(
              sb =>
                (lb.vkl_ma_dat_san && sb.vkl_ma_dat_san === lb.vkl_ma_dat_san) ||
                (sb.vkl_trang_thai !== 'cancelled' &&
                  sb.vkl_ma_san === lb.vkl_ma_san &&
                  sb.vkl_ngay_dat === lb.vkl_ngay_dat &&
                  sb.vkl_gio_bat_dau.slice(0, 5) === lb.vkl_gio_bat_dau.slice(0, 5) &&
                  sb.vkl_gio_ket_thuc.slice(0, 5) === lb.vkl_gio_ket_thuc.slice(0, 5))
            );
            if (!alreadyOnServer) {
              let safeId = lb.vkl_ma_lich_dat;
              if (usedIds.has(safeId)) {
                safeId = nextTempId++;
              }
              usedIds.add(safeId);
              remainingPending.push({ ...lb, vkl_ma_lich_dat: safeId });
            }
          });

          // Khi khách hàng đăng nhập, GET /bookings chỉ trả đơn của khách đó nên cần giữ lại dữ liệu của các tài khoản khác
          const preservedOtherBookings: VklLichDatSan[] = [];
          if (!isAdminSession && sessionUserId !== null) {
            existingLocalBookings.forEach(lb => {
              const belongsToCurrent =
                lb.vkl_ma_nguoi_dung !== null &&
                lb.vkl_ma_nguoi_dung !== undefined &&
                Number(lb.vkl_ma_nguoi_dung) === sessionUserId;
              const isPending = remainingPending.some(p => p.vkl_ma_dat_san === lb.vkl_ma_dat_san);
              const dupOnServer = serverBookings.some(sb => sb.vkl_ma_dat_san === lb.vkl_ma_dat_san);
              if (!belongsToCurrent && !isPending && !dupOnServer) {
                let safeId = lb.vkl_ma_lich_dat;
                if (usedIds.has(safeId)) {
                  safeId = nextTempId++;
                }
                usedIds.add(safeId);
                preservedOtherBookings.push({ ...lb, vkl_ma_lich_dat: safeId });
              }
            });
          }

          vklSetLocalPendingBookings(remainingPending);
          vklSetStorage('bookings', [...remainingPending, ...serverBookings, ...preservedOtherBookings]);

          // Đồng bộ bảng chi tiết giá, dịch vụ & lịch sử cập nhật (vkl_lich_su_dat_san) từ MySQL cho các đơn vừa tải
          const detailTargets = serverBookings.slice(0, 25);
          for (let i = 0; i < detailTargets.length; i += 5) {
            const batch = detailTargets.slice(i, i + 5);
            const details = await Promise.all(
              batch.map(sb => fetchBackendJson<any>(`/bookings/${sb.vkl_ma_lich_dat}`))
            );
            details.forEach((dRes, idx) => {
              if (dRes?.success && dRes.data) {
                vklMergeBookingDetailsIntoStorage(
                  batch[idx].vkl_ma_lich_dat,
                  dRes.data.priceBreakdown,
                  dRes.data.services,
                  dRes.data.history
                );
              }
            });
          }
        }

        if (usersRes?.success && Array.isArray(usersRes.data)) {
          const localUsers = vklGetStorage<VklNguoiDung[]>('users', VKL_INITIAL_USERS);
          const serverUsers: VklNguoiDung[] = usersRes.data.map((u: any) => {
            const match = localUsers.find(lu => lu.vkl_ma_nguoi_dung === Number(u.vkl_ma_nguoi_dung));
            return {
              ...match,
              ...u,
              vkl_ma_nguoi_dung: Number(u.vkl_ma_nguoi_dung)
            };
          });
          // Giữ lại các tài khoản đã đăng ký cục bộ nếu chưa đồng bộ lên MySQL
          const extraLocalUsers = localUsers.filter(
            lu => !serverUsers.some(su => su.vkl_email.toLowerCase() === lu.vkl_email.toLowerCase())
          );
          vklSetStorage('users', [...serverUsers, ...extraLocalUsers]);
        }

        if (consultRes?.success && Array.isArray(consultRes.data)) {
          vklSetStorage('consultations', consultRes.data.map((c: any) => ({
            ...c,
            vkl_ma_tu_van: Number(c.vkl_ma_tu_van),
            vkl_ngay_tao: vklNormalizeSqlDateTime(c.vkl_ngay_tao) || new Date().toISOString()
          })));
        }
      }

      // Thông báo cho các context và giao diện nạp lại dữ liệu mới từ MySQL
      try {
        window.dispatchEvent(new CustomEvent('picklepro_backend_synced'));
        window.dispatchEvent(new CustomEvent('picklepro_consultations_updated'));
      } catch {
        // Bỏ qua nếu không có window
      }

      return true;
    } catch {
      return false;
    } finally {
      activeSyncPromise = null;
    }
    })();
    return activeSyncPromise;
  },

  // CÁC HÀM ĐĂNG NHẬP / ĐĂNG KÝ KẾT NỐI BACKEND
  backendLogin: async (email: string, password: string) => {
    const res = await fetchBackendJson<any>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (res?.success && res.data?.token) {
      vklSetAuthToken(res.data.token);
      // Lưu trước thông tin phiên đăng nhập để syncWithBackend nhận diện đúng vai trò (admin/customer) ngay lần đồng bộ đầu tiên
      if (res.data.user) {
        try {
          sessionStorage.setItem('picklepro_session_user', JSON.stringify(res.data.user));
        } catch {
          // Bỏ qua lỗi lưu sessionStorage
        }
      }
      vklSetBackendSyncWarning('');
      await vklApi.syncWithBackend();
      return res;
    }
    return res;
  },

  backendRegister: async (data: { name: string; email: string; phone: string; password: string }) => {
    return fetchBackendJson<any>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  // 4. BẢNG GIÁ (vkl_bang_gia)
  getPricing: (): VklBangGia[] => {
    return vklGetStorage<VklBangGia[]>('pricing', VKL_INITIAL_PRICING);
  },
  updatePricing: (id: number, newPrice: number): VklBangGia | null => {
    const pricing = vklApi.getPricing();
    const idx = pricing.findIndex(p => p.vkl_ma_bang_gia === id);
    if (idx === -1) return null;
    pricing[idx] = {
      ...pricing[idx],
      vkl_gia_moi_gio: Math.max(0, Number(newPrice)),
      vkl_ngay_cap_nhat: new Date().toISOString()
    };
    vklSetStorage('pricing', pricing);

    void fetchBackendJson(`/courts/pricing/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ vkl_gia_moi_gio: Number(newPrice) })
    });
    return pricing[idx];
  },

  // 2. SÂN (vkl_san)
  getCourts: (): VklSan[] => {
    return vklGetStorage<VklSan[]>('courts', VKL_INITIAL_COURTS);
  },
  getCourtById: (id: number): VklSan | undefined => {
    const courts = vklApi.getCourts();
    return courts.find(c => c.vkl_ma_san === id);
  },
  saveCourt: (courtData: Partial<VklSan>): VklSan => {
    const courts = vklApi.getCourts();
    if (courtData.vkl_ma_san) {
      const index = courts.findIndex(c => c.vkl_ma_san === courtData.vkl_ma_san);
      if (index !== -1) {
        courts[index] = { ...courts[index], ...courtData };
        vklSetStorage('courts', courts);
        void fetchBackendJson(`/courts/${courtData.vkl_ma_san}`, {
          method: 'PUT',
          body: JSON.stringify({
            vkl_so_san: courts[index].vkl_so_san,
            vkl_ten_san: courts[index].vkl_ten_san,
            vkl_dia_chi: courts[index].vkl_dia_chi,
            vkl_mo_ta: courts[index].vkl_mo_ta,
            vkl_loai_san: courts[index].vkl_loai_san,
            vkl_trang_thai: courts[index].vkl_trang_thai
          })
        });
        return courts[index];
      }
    }
    const nextId = courts.length > 0 ? Math.max(...courts.map(c => c.vkl_ma_san)) + 1 : 1;
    const nextNumber = courts.length > 0 ? Math.max(...courts.map(c => c.vkl_so_san)) + 1 : 1;
    const newCourt: VklSan = {
      vkl_ma_san: nextId,
      vkl_so_san: courtData.vkl_so_san || nextNumber,
      vkl_ten_san: courtData.vkl_ten_san || `PicklePro Sân ${nextNumber}`,
      vkl_dia_chi: courtData.vkl_dia_chi || '123 Đường Láng, Đống Đa, Hà Nội',
      vkl_mo_ta: courtData.vkl_mo_ta || 'Sân tiêu chuẩn chất lượng cao PicklePro',
      vkl_loai_san: courtData.vkl_loai_san || 'indoor',
      vkl_trang_thai: courtData.vkl_trang_thai || 'available',
      vkl_hinh_anh: courtData.vkl_hinh_anh || '/images/courts/pickleball_indoor_court.jpg',
      vkl_tien_ich: courtData.vkl_tien_ich || ['Trong nhà', 'Đèn LED', 'Wifi'],
      vkl_ngay_tao: new Date().toISOString()
    };
    courts.push(newCourt);
    vklSetStorage('courts', courts);
    void fetchBackendJson('/courts', {
      method: 'POST',
      body: JSON.stringify({
        vkl_so_san: newCourt.vkl_so_san,
        vkl_ten_san: newCourt.vkl_ten_san,
        vkl_dia_chi: newCourt.vkl_dia_chi,
        vkl_mo_ta: newCourt.vkl_mo_ta,
        vkl_loai_san: newCourt.vkl_loai_san,
        vkl_trang_thai: newCourt.vkl_trang_thai
      })
    });
    return newCourt;
  },
  deleteCourt: (id: number): boolean => {
    const courts = vklApi.getCourts();
    const index = courts.findIndex(c => c.vkl_ma_san === id);
    if (index !== -1) {
      courts[index].vkl_trang_thai = 'inactive';
      vklSetStorage('courts', courts);
      void fetchBackendJson(`/courts/${id}`, { method: 'DELETE' });
      return true;
    }
    return false;
  },

  // 3. BẢO TRÌ SÂN (vkl_bao_tri_san)
  getMaintenance: (): VklBaoTriSan[] => {
    const list = vklGetStorage<VklBaoTriSan[]>('maintenance', VKL_INITIAL_MAINTENANCE);
    const courts = vklApi.getCourts();
    return list.map(m => {
      const c = courts.find(item => item.vkl_ma_san === m.vkl_ma_san);
      return {
        ...m,
        vkl_so_san: m.vkl_so_san ?? c?.vkl_so_san,
        vkl_ten_san: m.vkl_ten_san ?? c?.vkl_ten_san
      };
    });
  },
  createMaintenance: (data: {
    vkl_ma_san: number;
    vkl_tieu_de: string;
    vkl_noi_dung?: string;
    vkl_thoi_gian_bat_dau: string;
    vkl_thoi_gian_ket_thuc: string;
    vkl_trang_thai?: VklBaoTriSan['vkl_trang_thai'];
    vkl_nguoi_tao?: number | null;
  }): VklBaoTriSan => {
    if (data.vkl_thoi_gian_ket_thuc <= data.vkl_thoi_gian_bat_dau) {
      throw new Error('Thời gian kết thúc bảo trì phải sau thời gian bắt đầu!');
    }
    const status = data.vkl_trang_thai || 'scheduled';
    if (status === 'scheduled' || status === 'in_progress') {
      const bookings = vklApi.getBookings();
      const conflict = bookings.find(b => {
        if (b.vkl_ma_san !== data.vkl_ma_san) return false;
        if (!['pending', 'confirmed'].includes(b.vkl_trang_thai)) return false;
        const bStart = `${b.vkl_ngay_dat} ${b.vkl_gio_bat_dau.slice(0, 5)}:00`;
        const bEnd = `${b.vkl_ngay_dat} ${b.vkl_gio_ket_thuc.slice(0, 5)}:00`;
        return bStart < data.vkl_thoi_gian_ket_thuc && bEnd > data.vkl_thoi_gian_bat_dau;
      });
      if (conflict) {
        throw new Error(`Bảo trì bị trùng với lịch đặt #${conflict.vkl_ma_dat_san}!`);
      }
    }

    const list = vklGetStorage<VklBaoTriSan[]>('maintenance', VKL_INITIAL_MAINTENANCE);
    const nextId = list.length > 0 ? Math.max(...list.map(m => m.vkl_ma_bao_tri)) + 1 : 1;
    const item: VklBaoTriSan = {
      vkl_ma_bao_tri: nextId,
      vkl_ma_san: data.vkl_ma_san,
      vkl_tieu_de: data.vkl_tieu_de.trim(),
      vkl_noi_dung: data.vkl_noi_dung?.trim() || null,
      vkl_thoi_gian_bat_dau: data.vkl_thoi_gian_bat_dau,
      vkl_thoi_gian_ket_thuc: data.vkl_thoi_gian_ket_thuc,
      vkl_trang_thai: status,
      vkl_nguoi_tao: data.vkl_nguoi_tao ?? 1,
      vkl_ngay_tao: new Date().toISOString()
    };
    list.unshift(item);
    vklSetStorage('maintenance', list);
    void fetchBackendJson('/courts/maintenance', {
      method: 'POST',
      body: JSON.stringify(item)
    });
    return item;
  },
  updateMaintenance: (id: number, update: Partial<VklBaoTriSan>): VklBaoTriSan | null => {
    const list = vklGetStorage<VklBaoTriSan[]>('maintenance', VKL_INITIAL_MAINTENANCE);
    const idx = list.findIndex(m => m.vkl_ma_bao_tri === id);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...update };
    vklSetStorage('maintenance', list);
    void fetchBackendJson(`/courts/maintenance/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(update)
    });
    return list[idx];
  },

  // Helper kiểm tra xem một sân + ngày + khung giờ có đang bảo trì không
  isSlotInMaintenance: (courtId: number, dateStr: string, startTime: string, endTime: string): VklBaoTriSan | undefined => {
    const list = vklApi.getMaintenance();
    const slotStart = `${dateStr} ${startTime.slice(0, 5)}:00`;
    const slotEnd = `${dateStr} ${endTime.slice(0, 5)}:00`;
    return list.find(m => {
      if (m.vkl_ma_san !== courtId) return false;
      if (m.vkl_trang_thai !== 'scheduled' && m.vkl_trang_thai !== 'in_progress') return false;
      const mStart = m.vkl_thoi_gian_bat_dau.replace('T', ' ').slice(0, 19);
      const mEnd = m.vkl_thoi_gian_ket_thuc.replace('T', ' ').slice(0, 19);
      return slotStart < mEnd && slotEnd > mStart;
    });
  },

  // 6, 7, 8, 10. ĐẶT SÂN, CHI TIẾT GIÁ, LỊCH SỬ, CHI TIẾT DỊCH VỤ
  getBookings: (): VklLichDatSan[] => {
    return vklGetStorage<VklLichDatSan[]>('bookings', VKL_INITIAL_BOOKINGS);
  },
  getBookingById: (id: number): VklLichDatSan | undefined => {
    const bookings = vklApi.getBookings();
    return bookings.find(b => b.vkl_ma_lich_dat === id);
  },
  getBookingByCode: (code: string): VklLichDatSan | undefined => {
    const bookings = vklApi.getBookings();
    return bookings.find(b => b.vkl_ma_dat_san.toUpperCase() === code.toUpperCase());
  },
  getBookingPriceBreakdown: (bookingId: number): VklChiTietGiaDatSan[] => {
    const all = vklGetStorage<VklChiTietGiaDatSan[]>('price_breakdowns', VKL_INITIAL_PRICE_BREAKDOWNS);
    return all.filter(r => r.vkl_ma_lich_dat === bookingId);
  },
  getBookingHistory: (bookingId: number): VklLichSuDatSan[] => {
    const all = vklGetStorage<VklLichSuDatSan[]>('booking_history', VKL_INITIAL_BOOKING_HISTORY);
    return all
      .filter(r => r.vkl_ma_lich_dat === bookingId)
      .sort(
        (a, b) =>
          new Date(b.vkl_thoi_gian).getTime() - new Date(a.vkl_thoi_gian).getTime() ||
          b.vkl_ma_lich_su - a.vkl_ma_lich_su
      );
  },
  getAllBookingHistory: (): VklLichSuDatSan[] => {
    const all = vklGetStorage<VklLichSuDatSan[]>('booking_history', VKL_INITIAL_BOOKING_HISTORY);
    return [...all].sort(
      (a, b) =>
        new Date(b.vkl_thoi_gian).getTime() - new Date(a.vkl_thoi_gian).getTime() ||
        b.vkl_ma_lich_su - a.vkl_ma_lich_su
    );
  },
  getBookingServices: (bookingId: number): VklChiTietDichVu[] => {
    const all = vklGetStorage<VklChiTietDichVu[]>('booking_services', VKL_INITIAL_BOOKING_SERVICES);
    return all.filter(s => s.vkl_ma_lich_dat === bookingId);
  },

  createBooking: (data: {
    courtId: number;
    userId?: number | null;
    date: string;
    startTime: string;
    endTime: string;
    customerName: string;
    customerPhone: string;
    targetGroup?: string;
    note?: string;
    services?: Array<{ id: number; qty: number }>;
    paymentMethod: PaymentMethod;
    promoCode?: string;
    gift?: string;
    totalHours?: number;
    selectedHours?: string[];
  }): { booking: VklLichDatSan; invoice?: VklInvoice } => {
    const courts = vklApi.getCourts();
    const court = courts.find(c => c.vkl_ma_san === data.courtId);
    if (!court) throw new Error('Không tìm thấy sân');

    const startHHMM = data.startTime.slice(0, 5);
    const endHHMM = data.endTime.slice(0, 5);

    if (court.vkl_trang_thai !== 'available') {
      throw new Error(`Sân ${court.vkl_ten_san} hiện đang bảo trì hoặc ngưng hoạt động!`);
    }

    const maintConflict = vklApi.isSlotInMaintenance(data.courtId, data.date, startHHMM, endHHMM);
    if (maintConflict) {
      throw new Error(`Sân đang có lịch bảo trì "${maintConflict.vkl_tieu_de}" trong khung giờ này!`);
    }

    const bookings = vklApi.getBookings();
    const isOverlapped = bookings.some(b => {
      if (b.vkl_ma_san !== data.courtId || b.vkl_ngay_dat !== data.date) return false;
      if (!['pending', 'confirmed'].includes(b.vkl_trang_thai)) return false;
      return !(endHHMM <= b.vkl_gio_bat_dau.slice(0, 5) || startHHMM >= b.vkl_gio_ket_thuc.slice(0, 5));
    });
    if (isOverlapped) {
      throw new Error(`Khung giờ ${startHHMM} - ${endHHMM} ngày ${data.date} của ${court.vkl_ten_san} đã có người đặt!`);
    }

    // Tính giá động theo bảng vkl_bang_gia
    const pricingList = vklApi.getPricing();
    const slotPricing = vklCalculateSlotPricing(data.date, startHHMM, endHHMM, pricingList);
    const totalHours = data.totalHours || slotPricing.totalHours;
    const courtSubtotal = slotPricing.totalAmount;
    const avgRate = slotPricing.averageRate;

    // Giảm giá VIP
    let vipDiscountAmount = 0;
    const user = data.userId ? vklApi.getUserById(data.userId) : undefined;
    if (user?.vkl_vip_tier) {
      const vipPkg = VKL_VIP_PACKAGES.find(p => p.id === user.vkl_vip_tier);
      if (vipPkg) {
        vipDiscountAmount = Math.round((courtSubtotal * vipPkg.discountCourtPercent) / 100);
      }
    }

    // Mã khuyến mãi (DB + Voucher)
    let promoDiscountAmount = 0;
    let appliedPromoId: number | null = null;
    let appliedPromoCode: string | null = null;

    if (data.promoCode) {
      const code = data.promoCode.trim().toUpperCase();
      const dbPromo = vklApi.getPromotions().find(p => p.vkl_ma_khuyen_mai_code.toUpperCase() === code && p.vkl_trang_thai === 'active');
      if (dbPromo) {
        appliedPromoId = dbPromo.vkl_ma_khuyen_mai;
        appliedPromoCode = dbPromo.vkl_ma_khuyen_mai_code;
      } else {
        appliedPromoCode = code;
      }

      const calc = vklCalculateVoucherDiscount(code, user?.vkl_vip_tier, {
        date: data.date,
        startTime: startHHMM,
        endTime: endHHMM,
        pricePerHour: avgRate,
        totalHours,
        userId: data.userId ?? null
      });

      if (calc) {
        if (calc.fixedDiscountAmount && calc.fixedDiscountAmount > 0) {
          promoDiscountAmount = calc.fixedDiscountAmount;
          if (calc.vipBonusPercent > 0) {
            promoDiscountAmount += Math.round((courtSubtotal * calc.vipBonusPercent) / 100);
          }
        } else if (calc.specialPricePerHour && calc.isSpecialRateApplied) {
          const targetTotal = Math.min(courtSubtotal, calc.specialPricePerHour * totalHours);
          promoDiscountAmount = Math.max(0, courtSubtotal - targetTotal) + Math.round((courtSubtotal * calc.vipBonusPercent) / 100);
        } else {
          promoDiscountAmount = Math.round((courtSubtotal * (calc.basePercent + calc.vipBonusPercent)) / 100);
        }
      }
    }

    const totalDiscount = Math.min(courtSubtotal, vipDiscountAmount + promoDiscountAmount);

    // Tính tiền dịch vụ đi kèm (vkl_chi_tiet_dich_vu)
    const allServices = vklApi.getServices();
    const nextBookingId = bookings.length > 0 ? Math.max(...bookings.map(b => b.vkl_ma_lich_dat)) + 1 : 1;
    const bookingServices = vklGetStorage<VklChiTietDichVu[]>('booking_services', VKL_INITIAL_BOOKING_SERVICES);
    let nextSvcDetailId = bookingServices.length > 0 ? Math.max(...bookingServices.map(s => s.vkl_ma_chi_tiet_dich_vu || 0)) + 1 : 1;

    let serviceTotal = 0;
    const servicesAttached: VklChiTietDichVu[] = [];

    if (data.services && data.services.length > 0) {
      data.services.forEach(item => {
        const s = allServices.find(srv => srv.vkl_ma_dich_vu === item.id);
        if (s && item.qty > 0) {
          const lineTotal = Math.round(s.vkl_don_gia * item.qty);
          serviceTotal += lineTotal;
          const detail: VklChiTietDichVu = {
            vkl_ma_chi_tiet_dich_vu: nextSvcDetailId++,
            vkl_ma_lich_dat: nextBookingId,
            vkl_ma_dich_vu: s.vkl_ma_dich_vu,
            vkl_ma_dich_vu_code: s.vkl_ma_dich_vu_code,
            vkl_ten_dich_vu: s.vkl_ten_dich_vu,
            vkl_don_vi: s.vkl_don_vi,
            vkl_so_luong: item.qty,
            vkl_don_gia: s.vkl_don_gia,
            vkl_thanh_tien: lineTotal,
            vkl_ngay_tao: new Date().toISOString()
          };
          servicesAttached.push(detail);
          bookingServices.push(detail);
        }
      });
      vklSetStorage('booking_services', bookingServices);
    }

    const isCompetition = Boolean(
      (data.note && (data.note.toLowerCase().includes('thi đấu') || data.note.toLowerCase().includes('thi dau'))) ||
      data.gift ||
      data.targetGroup?.toLowerCase().includes('thi đấu')
    );
    const freeWaterGift = data.gift || (isCompetition ? 'Tặng kèm 02 chai nước khoáng mát lạnh miễn phí (Mục đích thi đấu)' : undefined);

    const grandTotal = Math.max(0, courtSubtotal + serviceTotal - totalDiscount);
    const bookingCode = vklGenerateBookingCode(data.date);
    const normalizedMethod = vklNormalizePaymentMethod(data.paymentMethod);

    // Ghi chi tiết giá từng buổi (vkl_chi_tiet_gia_dat_san)
    const allBreakdowns = vklGetStorage<VklChiTietGiaDatSan[]>('price_breakdowns', VKL_INITIAL_PRICE_BREAKDOWNS);
    let nextBrId = allBreakdowns.length > 0 ? Math.max(...allBreakdowns.map(x => x.vkl_ma_chi_tiet_gia || 0)) + 1 : 1;
    const createdBreakdowns: VklChiTietGiaDatSan[] = slotPricing.breakdown.map(br => ({
      vkl_ma_chi_tiet_gia: nextBrId++,
      vkl_ma_lich_dat: nextBookingId,
      ...br
    }));
    allBreakdowns.push(...createdBreakdowns);
    vklSetStorage('price_breakdowns', allBreakdowns);

    const newBooking: VklLichDatSan = {
      vkl_ma_lich_dat: nextBookingId,
      vkl_ma_dat_san: bookingCode,
      vkl_ma_nguoi_dung: data.userId || null,
      vkl_ma_san: data.courtId,
      vkl_ngay_dat: data.date,
      vkl_gio_bat_dau: startHHMM,
      vkl_gio_ket_thuc: endHHMM,
      vkl_doi_tuong: data.targetGroup || (isCompetition ? 'Thi đấu / Giao lưu' : 'Cá nhân'),
      vkl_tong_gio: totalHours,
      vkl_gia_moi_gio: avgRate,
      vkl_tong_tien: courtSubtotal,
      vkl_ma_khuyen_mai: appliedPromoId,
      vkl_ma_khuyen_mai_code: appliedPromoCode,
      vkl_tien_giam: totalDiscount,
      vkl_tien_dich_vu: serviceTotal,
      vkl_tong_thanh_toan: grandTotal,
      vkl_ten_nguoi_dat: data.customerName,
      vkl_sdt_nguoi_dat: data.customerPhone,
      vkl_ghi_chu: data.note || '',
      vkl_qua_tang: freeWaterGift,
      vkl_trang_thai: 'confirmed',
      vkl_trang_thai_thanh_toan: 'unpaid',
      vkl_phuong_thuc_thanh_toan: normalizedMethod,
      vkl_dich_vu_kem: servicesAttached,
      vkl_chi_tiet_gia: createdBreakdowns,
      vkl_ngay_tao: new Date().toISOString()
    };

    bookings.unshift(newBooking);
    vklSetStorage('bookings', bookings);
    // Lưu bản sao vào danh sách đơn cục bộ để không bị mất khi tải lại trang
    vklUpsertLocalPendingBooking(newBooking);

    // Ghi nhận lịch sử đặt sân (vkl_lich_su_dat_san)
    const historyList = vklGetStorage<VklLichSuDatSan[]>('booking_history', VKL_INITIAL_BOOKING_HISTORY);
    const nextHistId = historyList.length > 0 ? Math.max(...historyList.map(h => h.vkl_ma_lich_su)) + 1 : 1;
    historyList.unshift({
      vkl_ma_lich_su: nextHistId,
      vkl_ma_lich_dat: nextBookingId,
      vkl_trang_thai_cu: null,
      vkl_trang_thai_moi: 'confirmed',
      vkl_nguoi_thuc_hien: data.customerName || 'system',
      vkl_ghi_chu: data.note || 'Đặt sân mới thành công',
      vkl_thoi_gian: new Date().toISOString()
    });
    vklSetStorage('booking_history', historyList);

    // Đồng bộ lên Express backend và cập nhật lại ID thật từ MySQL
    // Chỉ truyền mã khuyến mãi khi mã đó tồn tại trong bảng vkl_khuyen_mai để tránh lỗi 400 từ backend
    if (vklGetAuthToken()) {
      const backendNote =
        appliedPromoCode && !appliedPromoId
          ? [data.note, `[Mã ưu đãi: ${appliedPromoCode}]`].filter(Boolean).join(' ')
          : data.note || null;

      inFlightBookingIds.add(nextBookingId);
      void fetchBackendJson<any>('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          vkl_ma_san: data.courtId,
          vkl_ngay_dat: data.date,
          vkl_gio_bat_dau: startHHMM,
          vkl_gio_ket_thuc: endHHMM,
          vkl_doi_tuong: newBooking.vkl_doi_tuong,
          vkl_ma_khuyen_mai: appliedPromoId,
          vkl_ma_khuyen_mai_code: appliedPromoId ? appliedPromoCode : null,
          vkl_ten_nguoi_dat: data.customerName,
          vkl_sdt_nguoi_dat: data.customerPhone,
          vkl_ghi_chu: backendNote,
          services: (data.services || []).map(s => ({
            vkl_ma_dich_vu: s.id,
            vkl_so_luong: s.qty
          }))
        })
      })
        .then(res => {
          if (res?.success && res.data?.vkl_ma_lich_dat) {
            vklReconcileCreatedBookingId(nextBookingId, res.data);
          } else if (res?._httpStatus === 401) {
            vklSetAuthToken(null);
            vklSetBackendSyncWarning('Phiên đăng nhập CSDL đã hết hạn nên đơn mới chưa lưu vào MySQL. Vui lòng đăng nhập lại.');
            vklDispatchBackendSynced();
          } else if (res && !res.success) {
            vklSetBackendSyncWarning(`Đơn #${newBooking.vkl_ma_dat_san} mới chỉ lưu tạm trên trình duyệt, MySQL từ chối: ${res.message || 'Lỗi dữ liệu'}`);
            vklDispatchBackendSynced();
          }
        })
        .finally(() => {
          inFlightBookingIds.delete(nextBookingId);
        });
    } else if (vklBackendOnline) {
      vklSetBackendSyncWarning('Bạn chưa có phiên đăng nhập CSDL nên đơn mới chỉ lưu tạm trên trình duyệt, chưa lưu vào MySQL.');
      vklDispatchBackendSynced();
    }

    // Đẩy thông báo cho Admin
    vklApi.addNotification({
      type: 'new_booking',
      title: `Đơn đặt sân mới #${newBooking.vkl_ma_dat_san}`,
      desc: `${newBooking.vkl_ten_nguoi_dat} (${newBooking.vkl_sdt_nguoi_dat}) vừa đặt ${court.vkl_ten_san} (${startHHMM} - ${endHHMM} ngày ${data.date})`,
      bookingId: nextBookingId,
      customerName: newBooking.vkl_ten_nguoi_dat,
      courtName: court.vkl_ten_san,
      amount: grandTotal
    });

    // Tiêu thụ voucher sau khi đặt sân thành công (theo tài khoản đặt)
    if (data.promoCode) {
      vklConsumeVoucherCode(data.promoCode, data.userId ?? null);
    }

    return { booking: newBooking };
  },

  // Đặt nhiều sân cùng lúc
  createMultipleBookings: (data: {
    items: Array<{
      courtId: number;
      startTime: string;
      endTime: string;
      selectedHours?: string[];
      totalHours?: number;
    }>;
    userId?: number | null;
    date: string;
    customerName: string;
    customerPhone: string;
    targetGroup?: string;
    note?: string;
    services?: Array<{ id: number; qty: number }>;
    paymentMethod: PaymentMethod;
    promoCode?: string;
    gift?: string;
  }): { bookings: VklLichDatSan[] } => {
    if (!data.items || data.items.length === 0) {
      throw new Error('Vui lòng chọn ít nhất 1 sân để đặt lịch!');
    }
    if (data.items.length === 1) {
      const only = data.items[0];
      const single = vklApi.createBooking({
        courtId: only.courtId,
        userId: data.userId,
        date: data.date,
        startTime: only.startTime,
        endTime: only.endTime,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        targetGroup: data.targetGroup,
        note: data.note,
        services: data.services,
        paymentMethod: data.paymentMethod,
        promoCode: data.promoCode,
        gift: data.gift,
        totalHours: only.totalHours,
        selectedHours: only.selectedHours
      });
      return { bookings: [single.booking] };
    }

    const courts = vklApi.getCourts();
    const existingBookings = vklApi.getBookings();
    const pricingList = vklApi.getPricing();

    const normalizedItems = data.items.map((item, idx) => {
      const court = courts.find(c => c.vkl_ma_san === item.courtId);
      if (!court) throw new Error(`Không tìm thấy sân #${item.courtId}`);

      const startHHMM = item.startTime.slice(0, 5);
      const endHHMM = item.endTime.slice(0, 5);

      if (court.vkl_trang_thai !== 'available') {
        throw new Error(`${court.vkl_ten_san} hiện đang bảo trì hoặc ngưng hoạt động!`);
      }

      const maintConflict = vklApi.isSlotInMaintenance(item.courtId, data.date, startHHMM, endHHMM);
      if (maintConflict) {
        throw new Error(`${court.vkl_ten_san} (${startHHMM} - ${endHHMM}) đang có lịch bảo trì "${maintConflict.vkl_tieu_de}"!`);
      }

      const isOverlapped = existingBookings.some(b => {
        if (b.vkl_ma_san !== item.courtId || b.vkl_ngay_dat !== data.date) return false;
        if (!['pending', 'confirmed'].includes(b.vkl_trang_thai)) return false;
        return !(endHHMM <= b.vkl_gio_bat_dau.slice(0, 5) || startHHMM >= b.vkl_gio_ket_thuc.slice(0, 5));
      });
      if (isOverlapped) {
        throw new Error(`Khung giờ ${startHHMM} - ${endHHMM} ngày ${data.date} của ${court.vkl_ten_san} đã có người đặt!`);
      }

      // Kiểm tra trùng giữa các item trong cùng đơn đặt nhiều sân
      for (let j = 0; j < idx; j++) {
        const prev = data.items[j];
        if (prev.courtId === item.courtId) {
          const pStart = prev.startTime.slice(0, 5);
          const pEnd = prev.endTime.slice(0, 5);
          if (!(endHHMM <= pStart || startHHMM >= pEnd)) {
            throw new Error(`${court.vkl_ten_san} bị trùng khung giờ trong cùng đơn đặt!`);
          }
        }
      }

      const slotPricing = vklCalculateSlotPricing(data.date, startHHMM, endHHMM, pricingList);
      const totalHours = item.totalHours || slotPricing.totalHours;
      return {
        court,
        startHHMM,
        endHHMM,
        totalHours,
        slotPricing,
        courtSubtotal: slotPricing.totalAmount,
        avgRate: slotPricing.averageRate
      };
    });

    const totalCourtSubtotal = normalizedItems.reduce((s, it) => s + it.courtSubtotal, 0);
    const totalCombinedHours = normalizedItems.reduce((s, it) => s + it.totalHours, 0);
    const combinedAvgRate = totalCombinedHours > 0 ? Math.round(totalCourtSubtotal / totalCombinedHours) : 70000;

    // Giảm giá VIP
    let vipDiscountTotal = 0;
    const user = data.userId ? vklApi.getUserById(data.userId) : undefined;
    if (user?.vkl_vip_tier) {
      const vipPkg = VKL_VIP_PACKAGES.find(p => p.id === user.vkl_vip_tier);
      if (vipPkg) {
        vipDiscountTotal = Math.round((totalCourtSubtotal * vipPkg.discountCourtPercent) / 100);
      }
    }

    // Mã khuyến mãi áp dụng 1 lần cho toàn bộ đơn nhiều sân
    let promoDiscountTotal = 0;
    let appliedPromoId: number | null = null;
    let appliedPromoCode: string | null = null;

    if (data.promoCode) {
      const code = data.promoCode.trim().toUpperCase();
      const dbPromo = vklApi.getPromotions().find(p => p.vkl_ma_khuyen_mai_code.toUpperCase() === code && p.vkl_trang_thai === 'active');
      if (dbPromo) {
        appliedPromoId = dbPromo.vkl_ma_khuyen_mai;
        appliedPromoCode = dbPromo.vkl_ma_khuyen_mai_code;
      } else {
        appliedPromoCode = code;
      }

      const calc = vklCalculateVoucherDiscount(code, user?.vkl_vip_tier, {
        date: data.date,
        startTime: normalizedItems[0].startHHMM,
        endTime: normalizedItems[0].endHHMM,
        pricePerHour: combinedAvgRate,
        totalHours: totalCombinedHours,
        userId: data.userId ?? null
      });

      if (calc) {
        if (calc.fixedDiscountAmount && calc.fixedDiscountAmount > 0) {
          promoDiscountTotal = calc.fixedDiscountAmount;
          if (calc.vipBonusPercent > 0) {
            promoDiscountTotal += Math.round((totalCourtSubtotal * calc.vipBonusPercent) / 100);
          }
        } else if (calc.specialPricePerHour && calc.isSpecialRateApplied) {
          const targetTotal = Math.min(totalCourtSubtotal, calc.specialPricePerHour * totalCombinedHours);
          promoDiscountTotal = Math.max(0, totalCourtSubtotal - targetTotal) + Math.round((totalCourtSubtotal * calc.vipBonusPercent) / 100);
        } else {
          promoDiscountTotal = Math.round((totalCourtSubtotal * (calc.basePercent + calc.vipBonusPercent)) / 100);
        }
      }
    }

    const totalOrderDiscount = Math.min(totalCourtSubtotal, vipDiscountTotal + promoDiscountTotal);

    // Phân bổ tiền giảm tỷ lệ theo tiền từng sân
    const itemDiscounts: number[] = new Array(normalizedItems.length).fill(0);
    if (totalOrderDiscount > 0 && totalCourtSubtotal > 0) {
      let remaining = totalOrderDiscount;
      normalizedItems.forEach((it, idx) => {
        if (idx === normalizedItems.length - 1) {
          itemDiscounts[idx] = Math.min(it.courtSubtotal, remaining);
        } else {
          const share = Math.min(it.courtSubtotal, Math.round((totalOrderDiscount * it.courtSubtotal) / totalCourtSubtotal));
          itemDiscounts[idx] = share;
          remaining -= share;
        }
      });
    }

    const allServices = vklApi.getServices();
    const bookings = existingBookings;
    const bookingServices = vklGetStorage<VklChiTietDichVu[]>('booking_services', VKL_INITIAL_BOOKING_SERVICES);
    const allBreakdowns = vklGetStorage<VklChiTietGiaDatSan[]>('price_breakdowns', VKL_INITIAL_PRICE_BREAKDOWNS);
    const historyList = vklGetStorage<VklLichSuDatSan[]>('booking_history', VKL_INITIAL_BOOKING_HISTORY);

    let nextBookingId = bookings.length > 0 ? Math.max(...bookings.map(b => b.vkl_ma_lich_dat)) + 1 : 1;
    let nextSvcDetailId = bookingServices.length > 0 ? Math.max(...bookingServices.map(s => s.vkl_ma_chi_tiet_dich_vu || 0)) + 1 : 1;
    let nextBrId = allBreakdowns.length > 0 ? Math.max(...allBreakdowns.map(x => x.vkl_ma_chi_tiet_gia || 0)) + 1 : 1;
    let nextHistId = historyList.length > 0 ? Math.max(...historyList.map(h => h.vkl_ma_lich_su)) + 1 : 1;

    const isCompetition = Boolean(
      (data.note && (data.note.toLowerCase().includes('thi đấu') || data.note.toLowerCase().includes('thi dau'))) ||
      data.gift ||
      data.targetGroup?.toLowerCase().includes('thi đấu')
    );
    const freeWaterGift = data.gift || (isCompetition ? 'Tặng kèm 02 chai nước khoáng mát lạnh miễn phí (Mục đích thi đấu)' : undefined);
    const normalizedMethod = vklNormalizePaymentMethod(data.paymentMethod);

    const uniqueCourtsCount = new Set(normalizedItems.map(it => it.court.vkl_ma_san)).size;
    const multiTag = uniqueCourtsCount > 1
      ? `Đặt cùng lúc ${uniqueCourtsCount} sân`
      : `Đặt cùng lúc ${normalizedItems.length} khung giờ`;
    const bookingNote = data.note
      ? `${data.note} (${multiTag})`
      : multiTag;

    const createdBookings: VklLichDatSan[] = [];

    normalizedItems.forEach((it, idx) => {
      const bookingId = nextBookingId++;
      const itemDiscount = itemDiscounts[idx];

      // Gắn dịch vụ đi kèm vào đơn đầu tiên
      let serviceTotal = 0;
      const servicesAttached: VklChiTietDichVu[] = [];
      if (idx === 0 && data.services && data.services.length > 0) {
        data.services.forEach(item => {
          const s = allServices.find(srv => srv.vkl_ma_dich_vu === item.id);
          if (s && item.qty > 0) {
            const lineTotal = Math.round(s.vkl_don_gia * item.qty);
            serviceTotal += lineTotal;
            const detail: VklChiTietDichVu = {
              vkl_ma_chi_tiet_dich_vu: nextSvcDetailId++,
              vkl_ma_lich_dat: bookingId,
              vkl_ma_dich_vu: s.vkl_ma_dich_vu,
              vkl_ma_dich_vu_code: s.vkl_ma_dich_vu_code,
              vkl_ten_dich_vu: s.vkl_ten_dich_vu,
              vkl_don_vi: s.vkl_don_vi,
              vkl_so_luong: item.qty,
              vkl_don_gia: s.vkl_don_gia,
              vkl_thanh_tien: lineTotal,
              vkl_ngay_tao: new Date().toISOString()
            };
            servicesAttached.push(detail);
            bookingServices.push(detail);
          }
        });
      }

      const grandTotal = Math.max(0, it.courtSubtotal + serviceTotal - itemDiscount);
      const bookingCode = `${vklGenerateBookingCode(data.date)}-${idx + 1}`;

      const createdBreakdowns: VklChiTietGiaDatSan[] = it.slotPricing.breakdown.map(br => ({
        vkl_ma_chi_tiet_gia: nextBrId++,
        vkl_ma_lich_dat: bookingId,
        ...br
      }));
      allBreakdowns.push(...createdBreakdowns);

      const newBooking: VklLichDatSan = {
        vkl_ma_lich_dat: bookingId,
        vkl_ma_dat_san: bookingCode,
        vkl_ma_nguoi_dung: data.userId || null,
        vkl_ma_san: it.court.vkl_ma_san,
        vkl_ngay_dat: data.date,
        vkl_gio_bat_dau: it.startHHMM,
        vkl_gio_ket_thuc: it.endHHMM,
        vkl_doi_tuong: data.targetGroup || (isCompetition ? 'Thi đấu / Giao lưu' : 'Cá nhân'),
        vkl_tong_gio: it.totalHours,
        vkl_gia_moi_gio: it.avgRate,
        vkl_tong_tien: it.courtSubtotal,
        vkl_ma_khuyen_mai: appliedPromoId,
        vkl_ma_khuyen_mai_code: appliedPromoCode,
        vkl_tien_giam: itemDiscount,
        vkl_tien_dich_vu: serviceTotal,
        vkl_tong_thanh_toan: grandTotal,
        vkl_ten_nguoi_dat: data.customerName,
        vkl_sdt_nguoi_dat: data.customerPhone,
        vkl_ghi_chu: bookingNote,
        vkl_qua_tang: idx === 0 ? freeWaterGift : undefined,
        vkl_trang_thai: 'confirmed',
        vkl_trang_thai_thanh_toan: 'unpaid',
        vkl_phuong_thuc_thanh_toan: normalizedMethod,
        vkl_dich_vu_kem: servicesAttached,
        vkl_chi_tiet_gia: createdBreakdowns,
        vkl_ngay_tao: new Date().toISOString()
      };

      bookings.unshift(newBooking);
      createdBookings.push(newBooking);
      // Lưu vào danh sách đơn cục bộ để bảo toàn dữ liệu khi tải lại trang
      vklUpsertLocalPendingBooking(newBooking);

      historyList.unshift({
        vkl_ma_lich_su: nextHistId++,
        vkl_ma_lich_dat: bookingId,
        vkl_trang_thai_cu: null,
        vkl_trang_thai_moi: 'confirmed',
        vkl_nguoi_thuc_hien: data.customerName || 'system',
        vkl_ghi_chu: bookingNote,
        vkl_thoi_gian: new Date().toISOString()
      });

      // Đồng bộ từng sân trong đơn đặt nhiều sân lên Express backend và cập nhật ID thật từ MySQL
      if (vklGetAuthToken()) {
        const backendMultiNote =
          appliedPromoCode && !appliedPromoId
            ? `${bookingNote} [Mã ưu đãi: ${appliedPromoCode}]`
            : bookingNote;

        inFlightBookingIds.add(bookingId);
        void fetchBackendJson<any>('/bookings', {
          method: 'POST',
          body: JSON.stringify({
            vkl_ma_san: it.court.vkl_ma_san,
            vkl_ngay_dat: data.date,
            vkl_gio_bat_dau: it.startHHMM,
            vkl_gio_ket_thuc: it.endHHMM,
            vkl_doi_tuong: newBooking.vkl_doi_tuong,
            vkl_ma_khuyen_mai: appliedPromoId,
            vkl_ma_khuyen_mai_code: appliedPromoId ? appliedPromoCode : null,
            vkl_ten_nguoi_dat: data.customerName,
            vkl_sdt_nguoi_dat: data.customerPhone,
            vkl_ghi_chu: backendMultiNote,
            services: idx === 0
              ? (data.services || []).map(s => ({ vkl_ma_dich_vu: s.id, vkl_so_luong: s.qty }))
              : []
          })
        })
          .then(res => {
            if (res?.success && res.data?.vkl_ma_lich_dat) {
              vklReconcileCreatedBookingId(bookingId, res.data);
            } else if (res?._httpStatus === 401) {
              vklSetAuthToken(null);
              vklSetBackendSyncWarning('Phiên đăng nhập CSDL đã hết hạn nên đơn mới chưa lưu vào MySQL. Vui lòng đăng nhập lại.');
              vklDispatchBackendSynced();
            } else if (res && !res.success) {
              vklSetBackendSyncWarning(`Đơn #${newBooking.vkl_ma_dat_san} mới chỉ lưu tạm trên trình duyệt, MySQL từ chối: ${res.message || 'Lỗi dữ liệu'}`);
              vklDispatchBackendSynced();
            }
          })
          .finally(() => {
            inFlightBookingIds.delete(bookingId);
          });
      } else if (vklBackendOnline) {
        vklSetBackendSyncWarning('Bạn chưa có phiên đăng nhập CSDL nên đơn mới chỉ lưu tạm trên trình duyệt, chưa lưu vào MySQL.');
        vklDispatchBackendSynced();
      }
    });

    vklSetStorage('booking_services', bookingServices);
    vklSetStorage('price_breakdowns', allBreakdowns);
    vklSetStorage('bookings', bookings);
    vklSetStorage('booking_history', historyList);

    const grandOrderPayable = createdBookings.reduce((sum, b) => sum + b.vkl_tong_thanh_toan, 0);
    const courtNamesLabel = Array.from(new Set(normalizedItems.map(it => it.court.vkl_ten_san))).join(', ');

    vklApi.addNotification({
      type: 'new_booking',
      title: `Đơn đặt ${uniqueCourtsCount} sân cùng lúc (${createdBookings.map(b => `#${b.vkl_ma_dat_san}`).join(', ')})`,
      desc: `${data.customerName} (${data.customerPhone}) vừa đặt ${courtNamesLabel} ngày ${data.date}`,
      bookingId: createdBookings[0].vkl_ma_lich_dat,
      customerName: data.customerName,
      courtName: courtNamesLabel,
      amount: grandOrderPayable
    });

    if (data.promoCode) {
      vklConsumeVoucherCode(data.promoCode, data.userId ?? null);
    }

    return { bookings: createdBookings };
  },

  addBookingService: (bookingId: number, serviceId: number, qty: number): boolean => {
    const bookings = vklApi.getBookings();
    const bIdx = bookings.findIndex(b => b.vkl_ma_lich_dat === bookingId);
    const srv = vklApi.getServices().find(s => s.vkl_ma_dich_vu === serviceId);
    if (bIdx === -1 || !srv || qty <= 0) return false;

    const allDetails = vklGetStorage<VklChiTietDichVu[]>('booking_services', VKL_INITIAL_BOOKING_SERVICES);
    const nextId = allDetails.length > 0 ? Math.max(...allDetails.map(d => d.vkl_ma_chi_tiet_dich_vu || 0)) + 1 : 1;
    const lineAmount = srv.vkl_don_gia * qty;
    const newDetail: VklChiTietDichVu = {
      vkl_ma_chi_tiet_dich_vu: nextId,
      vkl_ma_lich_dat: bookingId,
      vkl_ma_dich_vu: srv.vkl_ma_dich_vu,
      vkl_ma_dich_vu_code: srv.vkl_ma_dich_vu_code,
      vkl_ten_dich_vu: srv.vkl_ten_dich_vu,
      vkl_don_vi: srv.vkl_don_vi,
      vkl_so_luong: qty,
      vkl_don_gia: srv.vkl_don_gia,
      vkl_thanh_tien: lineAmount,
      vkl_ngay_tao: new Date().toISOString()
    };
    allDetails.push(newDetail);
    vklSetStorage('booking_services', allDetails);

    const svcForBooking = allDetails.filter(d => d.vkl_ma_lich_dat === bookingId);
    const totalSvc = svcForBooking.reduce((sum, d) => sum + d.vkl_thanh_tien, 0);
    const b = bookings[bIdx];
    b.vkl_tien_dich_vu = totalSvc;
    b.vkl_dich_vu_kem = svcForBooking;
    b.vkl_tong_thanh_toan = Math.max(0, Number(b.vkl_tong_tien) + totalSvc - Number(b.vkl_tien_giam || 0));
    vklSetStorage('bookings', bookings);

    const targetId = vklApi.resolveBookingId(bookingId);
    const isLocalOnlyPending = vklGetLocalPendingBookings().some(p => p.vkl_ma_lich_dat === targetId);
    if (!isLocalOnlyPending && !inFlightBookingIds.has(targetId) && vklGetAuthToken()) {
      void fetchBackendJson(`/bookings/${targetId}/services`, {
        method: 'POST',
        body: JSON.stringify({ vkl_ma_dich_vu: serviceId, vkl_so_luong: qty })
      });
    }
    return true;
  },

  removeBookingService: (bookingId: number, detailId: number): boolean => {
    const bookings = vklApi.getBookings();
    const bIdx = bookings.findIndex(b => b.vkl_ma_lich_dat === bookingId);
    if (bIdx === -1) return false;

    const allDetails = vklGetStorage<VklChiTietDichVu[]>('booking_services', VKL_INITIAL_BOOKING_SERVICES);
    const filtered = allDetails.filter(d => !(d.vkl_ma_lich_dat === bookingId && d.vkl_ma_chi_tiet_dich_vu === detailId));
    vklSetStorage('booking_services', filtered);

    const svcForBooking = filtered.filter(d => d.vkl_ma_lich_dat === bookingId);
    const totalSvc = svcForBooking.reduce((sum, d) => sum + d.vkl_thanh_tien, 0);
    const b = bookings[bIdx];
    b.vkl_tien_dich_vu = totalSvc;
    b.vkl_dich_vu_kem = svcForBooking;
    b.vkl_tong_thanh_toan = Math.max(0, Number(b.vkl_tong_tien) + totalSvc - Number(b.vkl_tien_giam || 0));
    vklSetStorage('bookings', bookings);

    const targetId = vklApi.resolveBookingId(bookingId);
    const isLocalOnlyPending = vklGetLocalPendingBookings().some(p => p.vkl_ma_lich_dat === targetId);
    if (!isLocalOnlyPending && !inFlightBookingIds.has(targetId) && vklGetAuthToken()) {
      void fetchBackendJson(`/bookings/${targetId}/services/${detailId}`, { method: 'DELETE' });
    }
    return true;
  },

  updateBookingStatus: (id: number, status: VklLichDatSan['vkl_trang_thai'], actor = 'system', note?: string): boolean => {
    const resolvedId = vklApi.resolveBookingId(id);
    const bookings = vklApi.getBookings();
    const b = bookings.find(item => item.vkl_ma_lich_dat === id || item.vkl_ma_lich_dat === resolvedId);
    if (b) {
      const bookingKeyId = b.vkl_ma_lich_dat;
      const oldStatus = b.vkl_trang_thai;
      b.vkl_trang_thai = status;
      b.vkl_ngay_cap_nhat = new Date().toISOString();
      vklSetStorage('bookings', bookings);

      // Đồng bộ trạng thái vào bản sao cục bộ nếu đơn chưa lên MySQL
      const pendingList = vklGetLocalPendingBookings();
      const pIdx = pendingList.findIndex(item => item.vkl_ma_lich_dat === bookingKeyId);
      if (pIdx !== -1) {
        pendingList[pIdx] = { ...pendingList[pIdx], vkl_trang_thai: status, vkl_ngay_cap_nhat: b.vkl_ngay_cap_nhat };
        vklSetLocalPendingBookings(pendingList);
      }

      if (oldStatus !== status) {
        const historyList = vklGetStorage<VklLichSuDatSan[]>('booking_history', VKL_INITIAL_BOOKING_HISTORY);
        const nextHistId = historyList.length > 0 ? Math.max(...historyList.map(h => h.vkl_ma_lich_su)) + 1 : 1;
        historyList.unshift({
          vkl_ma_lich_su: nextHistId,
          vkl_ma_lich_dat: bookingKeyId,
          vkl_trang_thai_cu: oldStatus,
          vkl_trang_thai_moi: status,
          vkl_nguoi_thuc_hien: actor,
          vkl_ghi_chu: note || null,
          vkl_thoi_gian: new Date().toISOString()
        });
        vklSetStorage('booking_history', historyList);
      }

      const isLocalOnlyPending = pendingList.some(item => item.vkl_ma_lich_dat === bookingKeyId);
      if (!isLocalOnlyPending && !inFlightBookingIds.has(bookingKeyId) && vklGetAuthToken()) {
        const sessionUser = vklGetSessionUser();
        const isAdminActor = actor === 'admin' || sessionUser?.vkl_vai_tro === 'admin';
        // Khách hàng hủy đơn phải gọi PATCH /bookings/:id/cancel; Admin mới có quyền gọi PUT /bookings/:id/status
        if (status === 'cancelled' && !isAdminActor) {
          void fetchBackendJson<any>(`/bookings/${bookingKeyId}/cancel`, {
            method: 'PATCH'
          }).then(res => {
            if (res && !res.success && res.message) {
              vklSetBackendSyncWarning(`Không thể đồng bộ hủy lên MySQL: ${res.message}`);
              vklDispatchBackendSynced();
            }
          });
        } else {
          void fetchBackendJson<any>(`/bookings/${bookingKeyId}/status`, {
            method: 'PUT',
            body: JSON.stringify({ vkl_trang_thai: status })
          }).then(res => {
            if (res && !res.success && res.message) {
              vklSetBackendSyncWarning(`Không thể cập nhật trạng thái lên MySQL: ${res.message}`);
              vklDispatchBackendSynced();
            }
          });
        }
      }
      return true;
    }
    return false;
  },

  updatePaymentStatus: (id: number, payStatus: VklLichDatSan['vkl_trang_thai_thanh_toan'], method?: PaymentMethod): boolean => {
    const resolvedId = vklApi.resolveBookingId(id);
    const bookings = vklApi.getBookings();
    const b = bookings.find(item => item.vkl_ma_lich_dat === id || item.vkl_ma_lich_dat === resolvedId);
    if (!b) return false;
    const bookingKeyId = b.vkl_ma_lich_dat;

    const normMethod = vklNormalizePaymentMethod(method || b.vkl_phuong_thuc_thanh_toan);
    b.vkl_trang_thai_thanh_toan = payStatus;
    b.vkl_phuong_thuc_thanh_toan = normMethod;
    vklSetStorage('bookings', bookings);

    // Đồng bộ trạng thái thanh toán vào bản sao cục bộ nếu đơn chưa lên MySQL
    const pendingList = vklGetLocalPendingBookings();
    const pIdx = pendingList.findIndex(item => item.vkl_ma_lich_dat === bookingKeyId);
    if (pIdx !== -1) {
      pendingList[pIdx] = {
        ...pendingList[pIdx],
        vkl_trang_thai_thanh_toan: payStatus,
        vkl_phuong_thuc_thanh_toan: normMethod
      };
      vklSetLocalPendingBookings(pendingList);
    }

    if (payStatus === 'paid') {
      const payable = vklGetBookingPayable(b);
      const payments = vklGetStorage<VklThanhToan[]>('payments', []);
      const existing = payments.find(p => p.vkl_ma_lich_dat === bookingKeyId && p.vkl_trang_thai === 'paid');
      if (!existing) {
        const nextPayId = payments.length > 0 ? Math.max(...payments.map(p => p.vkl_ma_thanh_toan)) + 1 : 1;
        payments.unshift({
          vkl_ma_thanh_toan: nextPayId,
          vkl_ma_giao_dich: vklGeneratePaymentCode(),
          vkl_ma_lich_dat: bookingKeyId,
          vkl_phuong_thuc: normMethod,
          vkl_so_tien: payable,
          vkl_trang_thai: 'paid',
          vkl_ma_tham_chieu_ngan_hang: normMethod === 'vietqr' ? `MB${Date.now().toString().slice(-8)}` : null,
          vkl_noi_dung: `Thanh toán lịch đặt ${b.vkl_ma_dat_san}`,
          vkl_thoi_gian_thanh_toan: new Date().toISOString(),
          vkl_ngay_tao: new Date().toISOString()
        });
        vklSetStorage('payments', payments);
      }

      // Nếu đơn đang chờ MySQL trả về ID thật hoặc chỉ lưu cục bộ, tránh gửi request gây lỗi 404
      const isLocalOnlyPending = pendingList.some(item => item.vkl_ma_lich_dat === bookingKeyId);
      if (!isLocalOnlyPending && !inFlightBookingIds.has(bookingKeyId) && vklGetAuthToken()) {
        void fetchBackendJson('/payments', {
          method: 'POST',
          body: JSON.stringify({
            vkl_ma_lich_dat: bookingKeyId,
            vkl_phuong_thuc: normMethod,
            vkl_noi_dung: `Thanh toán lịch đặt ${b.vkl_ma_dat_san}`
          })
        });
      }

      vklApi.addNotification({
        type: 'payment',
        title: `Thanh toán thành công #${b.vkl_ma_dat_san}`,
        desc: `Khách hàng ${b.vkl_ten_nguoi_dat} đã thanh toán ${payable.toLocaleString('vi-VN')}₫ (${normMethod === 'vietqr' ? 'VietQR Online' : 'Tại quầy sân'})`,
        bookingId: bookingKeyId,
        customerName: b.vkl_ten_nguoi_dat,
        amount: payable
      });
    }
    return true;
  },

  cancelBooking: (id: number): boolean => {
    const sessionUser = vklGetSessionUser();
    const actor = sessionUser?.vkl_vai_tro === 'admin' ? 'admin' : 'customer';
    const note = actor === 'admin' ? 'Admin hủy lịch đặt' : 'Khách hàng hủy lịch đặt';
    return vklApi.updateBookingStatus(id, 'cancelled', actor, note);
  },

  // Đổi sân / đổi ngày giờ cho đơn đặt đang hoạt động (không thêm cột DB mới, chỉ cập nhật các cột có sẵn + trường tạm)
  rescheduleBooking: (data: {
    bookingId: number;
    newCourtId: number;
    newDate: string;
    newStartTime: string;
    newEndTime: string;
    reason?: string;
    actor?: string;
  }): { booking: VklLichDatSan; priceDiff: number } => {
    const bookings = vklApi.getBookings();
    const idx = bookings.findIndex(b => b.vkl_ma_lich_dat === data.bookingId);
    if (idx === -1) throw new Error('Không tìm thấy đơn đặt sân cần đổi lịch');

    const booking = bookings[idx];
    if (!['pending', 'confirmed'].includes(booking.vkl_trang_thai)) {
      throw new Error('Chỉ có thể đổi lịch cho đơn đang chờ xác nhận hoặc đã xác nhận');
    }

    // Lấy ngày hôm nay theo giờ địa phương để chặn đổi về ngày đã qua
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (!data.newDate || data.newDate < todayStr) {
      throw new Error('Không thể đổi lịch sang ngày đã qua trong quá khứ!');
    }

    const startHHMM = data.newStartTime.slice(0, 5);
    const endHHMM = data.newEndTime.slice(0, 5);
    const startH = parseInt(startHHMM.split(':')[0], 10);
    const endH = parseInt(endHHMM.split(':')[0], 10);
    if (Number.isNaN(startH) || Number.isNaN(endH) || startH < 6 || endH > 22 || endH <= startH) {
      throw new Error('Khung giờ đổi lịch không hợp lệ (chỉ hỗ trợ 06:00 - 22:00)');
    }

    const courts = vklApi.getCourts();
    const newCourt = courts.find(c => c.vkl_ma_san === data.newCourtId);
    const oldCourt = courts.find(c => c.vkl_ma_san === booking.vkl_ma_san);
    if (!newCourt) throw new Error('Không tìm thấy sân muốn chuyển sang');
    if (newCourt.vkl_trang_thai !== 'available') {
      throw new Error(`${newCourt.vkl_ten_san} hiện đang bảo trì hoặc ngưng hoạt động!`);
    }

    // Kiểm tra trùng lịch bảo trì của sân đích
    const maintConflict = vklApi.isSlotInMaintenance(data.newCourtId, data.newDate, startHHMM, endHHMM);
    if (maintConflict) {
      throw new Error(`Sân đang có lịch bảo trì "${maintConflict.vkl_tieu_de}" trong khung giờ này!`);
    }

    // Kiểm tra trùng lịch đặt với các đơn khác (loại trừ chính đơn đang đổi)
    const isOverlapped = bookings.some(b => {
      if (b.vkl_ma_lich_dat === booking.vkl_ma_lich_dat) return false;
      if (b.vkl_ma_san !== data.newCourtId || b.vkl_ngay_dat !== data.newDate) return false;
      if (!['pending', 'confirmed'].includes(b.vkl_trang_thai)) return false;
      return !(endHHMM <= b.vkl_gio_bat_dau.slice(0, 5) || startHHMM >= b.vkl_gio_ket_thuc.slice(0, 5));
    });
    if (isOverlapped) {
      throw new Error(`${newCourt.vkl_ten_san} khung ${startHHMM} - ${endHHMM} ngày ${data.newDate} đã có người đặt!`);
    }

    // Tính lại giá theo bảng giá vkl_bang_gia cho lịch mới
    const pricingList = vklApi.getPricing();
    const slotPricing = vklCalculateSlotPricing(data.newDate, startHHMM, endHHMM, pricingList);
    const oldCourtTotal = Number(booking.vkl_tong_tien || 0);
    const oldDiscount = Number(booking.vkl_tien_giam || 0);
    const serviceFee = Number(booking.vkl_tien_dich_vu || 0);
    const oldPayable = vklGetBookingPayable(booking);

    // Giữ tỷ lệ giảm giá tương ứng (hoặc tối đa không vượt tiền sân mới)
    const discountRatio = oldCourtTotal > 0 ? oldDiscount / oldCourtTotal : 0;
    const newDiscount = oldDiscount > 0 ? Math.min(slotPricing.totalAmount, Math.round(slotPricing.totalAmount * discountRatio)) : 0;
    const newPayable = Math.max(0, slotPricing.totalAmount + serviceFee - newDiscount);
    const priceDiff = newPayable - oldPayable;

    const oldCourtLabel = oldCourt?.vkl_ten_san || booking.vkl_ten_san || `Sân ${booking.vkl_ma_san}`;
    const oldDate = booking.vkl_ngay_dat;
    const oldTimeRange = `${booking.vkl_gio_bat_dau.slice(0, 5)} - ${booking.vkl_gio_ket_thuc.slice(0, 5)}`;

    // Cập nhật trực tiếp vào các cột hiện có của đơn đặt sân
    const updatedBooking: VklLichDatSan = {
      ...booking,
      vkl_ma_san: newCourt.vkl_ma_san,
      vkl_ten_san: newCourt.vkl_ten_san,
      vkl_so_san: newCourt.vkl_so_san,
      vkl_dia_chi: newCourt.vkl_dia_chi,
      vkl_ngay_dat: data.newDate,
      vkl_gio_bat_dau: startHHMM,
      vkl_gio_ket_thuc: endHHMM,
      vkl_tong_gio: slotPricing.totalHours,
      vkl_gia_moi_gio: slotPricing.averageRate,
      vkl_tong_tien: slotPricing.totalAmount,
      vkl_tien_giam: newDiscount,
      vkl_tong_thanh_toan: newPayable,
      vkl_ngay_cap_nhat: new Date().toISOString(),
      // Trường tạm thời lưu ở client để hiển thị huy hiệu đã đổi lịch
      vkl_doi_lich_tam: {
        san_cu: oldCourtLabel,
        ngay_cu: oldDate,
        gio_cu: oldTimeRange,
        ly_do: data.reason?.trim() || undefined,
        chenh_lech: priceDiff,
        thoi_gian: new Date().toISOString()
      }
    };

    bookings[idx] = updatedBooking;
    vklSetStorage('bookings', bookings);

    // Lưu bản ghi đổi lịch tạm thời để không bị mất khi đồng bộ lại với backend
    vklSetRescheduleOverride(booking.vkl_ma_lich_dat, {
      vkl_ma_san: updatedBooking.vkl_ma_san,
      vkl_ten_san: updatedBooking.vkl_ten_san,
      vkl_so_san: updatedBooking.vkl_so_san,
      vkl_dia_chi: updatedBooking.vkl_dia_chi,
      vkl_ngay_dat: updatedBooking.vkl_ngay_dat,
      vkl_gio_bat_dau: updatedBooking.vkl_gio_bat_dau,
      vkl_gio_ket_thuc: updatedBooking.vkl_gio_ket_thuc,
      vkl_tong_gio: updatedBooking.vkl_tong_gio,
      vkl_gia_moi_gio: updatedBooking.vkl_gia_moi_gio,
      vkl_tong_tien: updatedBooking.vkl_tong_tien,
      vkl_tien_giam: updatedBooking.vkl_tien_giam,
      vkl_tong_thanh_toan: updatedBooking.vkl_tong_thanh_toan,
      vkl_ngay_cap_nhat: updatedBooking.vkl_ngay_cap_nhat,
      vkl_doi_lich_tam: updatedBooking.vkl_doi_lich_tam
    });
    const pendingList = vklGetLocalPendingBookings();
    const pIdx = pendingList.findIndex(item => item.vkl_ma_lich_dat === booking.vkl_ma_lich_dat);
    if (pIdx !== -1) {
      pendingList[pIdx] = updatedBooking;
      vklSetLocalPendingBookings(pendingList);
    }

    // Cập nhật chi tiết giá theo khung giờ mới (vkl_chi_tiet_gia_dat_san)
    const allBreakdowns = vklGetStorage<VklChiTietGiaDatSan[]>('price_breakdowns', VKL_INITIAL_PRICE_BREAKDOWNS);
    const otherBreakdowns = allBreakdowns.filter(r => r.vkl_ma_lich_dat !== booking.vkl_ma_lich_dat);
    let nextBdId = otherBreakdowns.length > 0 ? Math.max(...otherBreakdowns.map(r => r.vkl_ma_chi_tiet_gia || 0)) + 1 : 1;
    const newBreakdowns: VklChiTietGiaDatSan[] = slotPricing.breakdown.map((br) => ({
      ...br,
      vkl_ma_chi_tiet_gia: nextBdId++,
      vkl_ma_lich_dat: booking.vkl_ma_lich_dat
    }));
    vklSetStorage('price_breakdowns', [...otherBreakdowns, ...newBreakdowns]);

    // Ghi lịch sử thay đổi vào bảng vkl_lich_su_dat_san có sẵn
    const historyList = vklGetStorage<VklLichSuDatSan[]>('booking_history', VKL_INITIAL_BOOKING_HISTORY);
    const nextHistId = historyList.length > 0 ? Math.max(...historyList.map(h => h.vkl_ma_lich_su)) + 1 : 1;
    const reasonText = data.reason?.trim() ? ` • Lý do: ${data.reason.trim()}` : '';
    const diffText = priceDiff === 0
      ? 'Không chênh lệch'
      : priceDiff > 0
      ? `Tăng +${priceDiff.toLocaleString('vi-VN')}₫`
      : `Giảm ${priceDiff.toLocaleString('vi-VN')}₫`;

    historyList.unshift({
      vkl_ma_lich_su: nextHistId,
      vkl_ma_lich_dat: booking.vkl_ma_lich_dat,
      vkl_trang_thai_cu: booking.vkl_trang_thai,
      vkl_trang_thai_moi: booking.vkl_trang_thai,
      vkl_nguoi_thuc_hien: data.actor || 'customer',
      vkl_ghi_chu: `Đổi lịch từ ${oldCourtLabel} (${oldDate} ${oldTimeRange}) sang ${newCourt.vkl_ten_san} (${data.newDate} ${startHHMM} - ${endHHMM}) • ${diffText}${reasonText}`,
      vkl_thoi_gian: new Date().toISOString()
    });
    vklSetStorage('booking_history', historyList);

    // Gửi thông báo cho quản trị viên
    vklApi.addNotification({
      type: 'new_booking',
      title: `Đổi lịch đặt sân #${booking.vkl_ma_dat_san}`,
      desc: `${booking.vkl_ten_nguoi_dat} đã đổi từ ${oldCourtLabel} (${oldDate} ${oldTimeRange}) sang ${newCourt.vkl_ten_san} (${data.newDate} ${startHHMM}-${endHHMM})`,
      bookingId: booking.vkl_ma_lich_dat,
      customerName: booking.vkl_ten_nguoi_dat,
      courtName: newCourt.vkl_ten_san,
      amount: newPayable
    });

    // Đồng bộ lên backend nếu đơn đã có trên MySQL và có phiên đăng nhập
    const isLocalOnlyPending = pendingList.some(item => item.vkl_ma_lich_dat === booking.vkl_ma_lich_dat);
    if (!isLocalOnlyPending && !inFlightBookingIds.has(booking.vkl_ma_lich_dat) && vklGetAuthToken()) {
      void fetchBackendJson(`/bookings/${booking.vkl_ma_lich_dat}`, {
        method: 'PUT',
        body: JSON.stringify({
          vkl_ma_san: newCourt.vkl_ma_san,
          vkl_ngay_dat: data.newDate,
          vkl_gio_bat_dau: startHHMM,
          vkl_gio_ket_thuc: endHHMM,
          vkl_tong_gio: slotPricing.totalHours,
          vkl_gia_moi_gio: slotPricing.averageRate,
          vkl_tong_tien: slotPricing.totalAmount,
          vkl_tien_giam: newDiscount,
          vkl_tong_thanh_toan: newPayable
        })
      });
    }

    return { booking: updatedBooking, priceDiff };
  },

  // 11. THANH TOÁN & HÓA ĐƠN ĐỘNG (vkl_thanh_toan + JOIN view /api/invoices)
  getPayments: (): VklThanhToan[] => {
    const payments = vklGetStorage<VklThanhToan[]>('payments', []);
    const bookings = vklApi.getBookings();
    return payments.map(p => {
      const b = bookings.find(item => item.vkl_ma_lich_dat === p.vkl_ma_lich_dat);
      return {
        ...p,
        vkl_ma_dat_san: b?.vkl_ma_dat_san || p.vkl_ma_dat_san || (p.vkl_ma_lich_dat === 0 ? 'VIP-PASS' : `#${p.vkl_ma_lich_dat}`),
        vkl_tong_tien: b?.vkl_tong_tien,
        vkl_tien_giam: b?.vkl_tien_giam,
        vkl_tien_dich_vu: b?.vkl_tien_dich_vu,
        vkl_tong_thanh_toan: b ? vklGetBookingPayable(b) : p.vkl_so_tien
      };
    });
  },

  refundPayment: (paymentId: number): boolean => {
    const payments = vklGetStorage<VklThanhToan[]>('payments', []);
    const idx = payments.findIndex(p => p.vkl_ma_thanh_toan === paymentId);
    if (idx === -1 || payments[idx].vkl_trang_thai !== 'paid') {
      return false;
    }
    payments[idx].vkl_trang_thai = 'refunded';
    vklSetStorage('payments', payments);

    if (payments[idx].vkl_ma_lich_dat > 0) {
      const bookings = vklApi.getBookings();
      const b = bookings.find(item => item.vkl_ma_lich_dat === payments[idx].vkl_ma_lich_dat);
      if (b) {
        b.vkl_trang_thai_thanh_toan = 'refunded';
        vklSetStorage('bookings', bookings);
      }
    }

    void fetchBackendJson(`/payments/${paymentId}/refund`, { method: 'PATCH' });
    return true;
  },

  // Tương đương GET /api/invoices: JOIN vkl_thanh_toan + vkl_lich_dat_san + vkl_san + vkl_nguoi_dung
  getInvoices: (): VklInvoice[] => {
    const payments = vklGetStorage<VklThanhToan[]>('payments', []);
    const bookings = vklApi.getBookings();
    const courts = vklApi.getCourts();
    const users = vklApi.getUsers();

    return payments
      .map(p => {
        const b = bookings.find(item => item.vkl_ma_lich_dat === p.vkl_ma_lich_dat);
        const c = b ? courts.find(ct => ct.vkl_ma_san === b.vkl_ma_san) : undefined;
        const u = b?.vkl_ma_nguoi_dung ? users.find(us => us.vkl_ma_nguoi_dung === b.vkl_ma_nguoi_dung) : undefined;
        return {
          vkl_ma_thanh_toan: p.vkl_ma_thanh_toan,
          vkl_so_hoa_don: `HD-${p.vkl_ma_giao_dich}`,
          vkl_ma_giao_dich: p.vkl_ma_giao_dich,
          vkl_ma_lich_dat: p.vkl_ma_lich_dat,
          vkl_phuong_thuc: vklNormalizePaymentMethod(p.vkl_phuong_thuc),
          vkl_tong_tien: p.vkl_so_tien,
          vkl_trang_thai: p.vkl_trang_thai,
          vkl_thoi_gian_thanh_toan: p.vkl_thoi_gian_thanh_toan ?? null,
          vkl_ngay_tao: p.vkl_ngay_tao,
          vkl_ma_dat_san: b?.vkl_ma_dat_san || (p.vkl_ma_lich_dat === 0 ? 'THE-VIP' : `#${p.vkl_ma_lich_dat}`),
          vkl_ngay_dat: b?.vkl_ngay_dat || p.vkl_ngay_tao.split('T')[0],
          vkl_tien_san: b?.vkl_tong_tien ?? p.vkl_so_tien,
          vkl_tien_giam: b?.vkl_tien_giam ?? 0,
          vkl_tien_dich_vu: b?.vkl_tien_dich_vu ?? 0,
          vkl_tong_thanh_toan: b ? vklGetBookingPayable(b) : p.vkl_so_tien,
          vkl_ten_nguoi_dat: b?.vkl_ten_nguoi_dat || p.vkl_noi_dung || 'Khách hàng PicklePro',
          vkl_sdt_nguoi_dat: b?.vkl_sdt_nguoi_dat || '—',
          vkl_ten_san: c?.vkl_ten_san || (p.vkl_ma_lich_dat === 0 ? 'Gói Hội Viên VIP' : 'Sân PicklePro'),
          vkl_email: u?.vkl_email || null
        };
      })
      .sort((a, b) => new Date(b.vkl_ngay_tao).getTime() - new Date(a.vkl_ngay_tao).getTime());
  },

  // 1. NGƯỜI DÙNG & AUTH (vkl_nguoi_dung)
  getUsers: (): VklNguoiDung[] => {
    return vklGetStorage<VklNguoiDung[]>('users', VKL_INITIAL_USERS);
  },
  getUserById: (id: number): VklNguoiDung | undefined => {
    const users = vklApi.getUsers();
    return users.find(u => u.vkl_ma_nguoi_dung === id);
  },
  getUserByPhone: (phone: string): VklNguoiDung | undefined => {
    const users = vklApi.getUsers();
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    return users.find(u => u.vkl_so_dien_thoai.replace(/[^0-9]/g, '') === cleanPhone);
  },
  getUserByEmail: (email: string): VklNguoiDung | undefined => {
    const users = vklApi.getUsers();
    return users.find(u => u.vkl_email.toLowerCase() === email.toLowerCase());
  },
  resetPasswordByPhone: (phone: string, newPassword: string): VklNguoiDung => {
    const users = vklApi.getUsers();
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const user = users.find(u => u.vkl_so_dien_thoai.replace(/[^0-9]/g, '') === cleanPhone);
    if (!user) {
      throw new Error(`Không tìm thấy tài khoản nào với số điện thoại ${phone}!`);
    }
    user.vkl_mat_khau = newPassword;
    vklSetStorage('users', users);
    return user;
  },
  saveUser: (userData: Partial<VklNguoiDung>): VklNguoiDung => {
    const users = vklApi.getUsers();
    if (userData.vkl_ma_nguoi_dung) {
      const idx = users.findIndex(u => u.vkl_ma_nguoi_dung === userData.vkl_ma_nguoi_dung);
      if (idx !== -1) {
        users[idx] = { ...users[idx], ...userData, vkl_ngay_cap_nhat: new Date().toISOString() };
        vklSetStorage('users', users);
        return users[idx];
      }
    }
    const nextId = users.length > 0 ? Math.max(...users.map(u => u.vkl_ma_nguoi_dung)) + 1 : 1;
    const newUser: VklNguoiDung = {
      vkl_ma_nguoi_dung: nextId,
      vkl_ho_ten: userData.vkl_ho_ten || 'Khách hàng',
      vkl_email: userData.vkl_email || '',
      vkl_so_dien_thoai: userData.vkl_so_dien_thoai || '',
      vkl_mat_khau: userData.vkl_mat_khau || 'KhachHang@123',
      vkl_vai_tro: userData.vkl_vai_tro || 'customer',
      vkl_trang_thai: userData.vkl_trang_thai || 'active',
      vkl_ngay_tao: new Date().toISOString()
    };
    users.push(newUser);
    vklSetStorage('users', users);
    return newUser;
  },
  updateUserStatus: (userId: number, status: UserStatus): boolean => {
    const users = vklApi.getUsers();
    const idx = users.findIndex(u => u.vkl_ma_nguoi_dung === userId);
    if (idx === -1) return false;
    users[idx].vkl_trang_thai = status;
    users[idx].vkl_ngay_cap_nhat = new Date().toISOString();
    vklSetStorage('users', users);
    void fetchBackendJson(`/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ vkl_trang_thai: status })
    });
    return true;
  },

  // ĐĂNG KÝ THẺ VIP
  registerVipTier: (userId: number, packageId: VipTierId, paymentMethod: PaymentMethod): { user: VklNguoiDung; pkg: VklVipPackage } => {
    const users = vklApi.getUsers();
    const user = users.find(u => u.vkl_ma_nguoi_dung === userId);
    if (!user) throw new Error('Vui lòng đăng nhập để nâng cấp gói VIP!');

    const pkg = VKL_VIP_PACKAGES.find(p => p.id === packageId);
    if (!pkg) throw new Error('Gói VIP không hợp lệ!');

    const expiryDate = new Date();
    if (pkg.cycle === 'weekly') {
      expiryDate.setDate(expiryDate.getDate() + 7);
    } else {
      expiryDate.setDate(expiryDate.getDate() + 30);
    }

    user.vkl_vip_tier = packageId;
    user.vkl_vip_expire_date = expiryDate.toISOString().split('T')[0];
    vklSetStorage('users', users);

    const normMethod = vklNormalizePaymentMethod(paymentMethod);
    const payments = vklGetStorage<VklThanhToan[]>('payments', []);
    const nextPayId = payments.length > 0 ? Math.max(...payments.map(p => p.vkl_ma_thanh_toan)) + 1 : 1;
    payments.unshift({
      vkl_ma_thanh_toan: nextPayId,
      vkl_ma_giao_dich: vklGeneratePaymentCode(),
      vkl_ma_lich_dat: 0,
      vkl_phuong_thuc: normMethod,
      vkl_so_tien: pkg.price,
      vkl_trang_thai: 'paid',
      vkl_ma_tham_chieu_ngan_hang: normMethod === 'vietqr' ? `MBVIP${Date.now().toString().slice(-6)}` : null,
      vkl_noi_dung: `Đăng ký thẻ VIP ${pkg.name} (${normMethod === 'vietqr' ? 'VietQR Online' : 'Tại quầy sân'})`,
      vkl_thoi_gian_thanh_toan: new Date().toISOString(),
      vkl_ngay_tao: new Date().toISOString()
    });
    vklSetStorage('payments', payments);

    vklApi.addNotification({
      type: 'vip_registration',
      title: `Đăng ký VIP: ${user.vkl_ho_ten}`,
      desc: `${user.vkl_ho_ten} (${user.vkl_so_dien_thoai}) đã nâng cấp ${pkg.name} - ${pkg.price.toLocaleString('vi-VN')}₫`,
      customerName: user.vkl_ho_ten,
      amount: pkg.price
    });

    return { user, pkg };
  },

  // 9. DỊCH VỤ (vkl_dich_vu)
  getServices: (): VklDichVu[] => {
    return vklGetStorage<VklDichVu[]>('services', VKL_INITIAL_SERVICES);
  },
  saveService: (serviceData: Partial<VklDichVu>): VklDichVu => {
    const services = vklApi.getServices();
    if (serviceData.vkl_ma_dich_vu) {
      const idx = services.findIndex(s => s.vkl_ma_dich_vu === serviceData.vkl_ma_dich_vu);
      if (idx !== -1) {
        services[idx] = { ...services[idx], ...serviceData };
        vklSetStorage('services', services);
        void fetchBackendJson(`/services/${serviceData.vkl_ma_dich_vu}`, {
          method: 'PUT',
          body: JSON.stringify(services[idx])
        });
        return services[idx];
      }
    }
    const nextId = services.length > 0 ? Math.max(...services.map(s => s.vkl_ma_dich_vu)) + 1 : 1;
    const newService: VklDichVu = {
      vkl_ma_dich_vu: nextId,
      vkl_ma_dich_vu_code: (serviceData.vkl_ma_dich_vu_code || `DV${String(nextId).padStart(3, '0')}`).toUpperCase(),
      vkl_ten_dich_vu: serviceData.vkl_ten_dich_vu || 'Dịch vụ mới',
      vkl_mo_ta: serviceData.vkl_mo_ta || '',
      vkl_don_gia: Number(serviceData.vkl_don_gia || 0),
      vkl_don_vi: serviceData.vkl_don_vi || 'lan',
      vkl_trang_thai: serviceData.vkl_trang_thai || 'active',
      vkl_ngay_tao: new Date().toISOString()
    };
    services.push(newService);
    vklSetStorage('services', services);
    void fetchBackendJson('/services', { method: 'POST', body: JSON.stringify(newService) });
    return newService;
  },
  deleteService: (id: number): boolean => {
    const services = vklApi.getServices();
    const idx = services.findIndex(s => s.vkl_ma_dich_vu === id);
    if (idx === -1) return false;
    services[idx].vkl_trang_thai = 'inactive';
    vklSetStorage('services', services);
    void fetchBackendJson(`/services/${id}`, { method: 'DELETE' });
    return true;
  },

  // 5. KHUYẾN MÃI (vkl_khuyen_mai)
  getPromotions: (): VklKhuyenMai[] => {
    return vklGetStorage<VklKhuyenMai[]>('promotions', VKL_INITIAL_PROMOTIONS);
  },
  savePromotion: (promoData: Partial<VklKhuyenMai>): VklKhuyenMai => {
    const promos = vklApi.getPromotions();
    if (promoData.vkl_ma_khuyen_mai) {
      const idx = promos.findIndex(p => p.vkl_ma_khuyen_mai === promoData.vkl_ma_khuyen_mai);
      if (idx !== -1) {
        promos[idx] = { ...promos[idx], ...promoData };
        vklSetStorage('promotions', promos);
        void fetchBackendJson(`/promotions/${promoData.vkl_ma_khuyen_mai}`, {
          method: 'PUT',
          body: JSON.stringify(promos[idx])
        });
        return promos[idx];
      }
    }
    const nextId = promos.length > 0 ? Math.max(...promos.map(p => p.vkl_ma_khuyen_mai)) + 1 : 1;
    const today = new Date().toISOString().split('T')[0];
    const nextYear = new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0];
    const newPromo: VklKhuyenMai = {
      vkl_ma_khuyen_mai: nextId,
      vkl_ma_khuyen_mai_code: (promoData.vkl_ma_khuyen_mai_code || `KM${nextId}`).toUpperCase(),
      vkl_ten_khuyen_mai: promoData.vkl_ten_khuyen_mai || 'Khuyến mãi mới',
      vkl_mo_ta: promoData.vkl_mo_ta || '',
      vkl_loai_giam: promoData.vkl_loai_giam || 'percent',
      vkl_gia_tri: Number(promoData.vkl_gia_tri || 10),
      vkl_don_toi_thieu: Number(promoData.vkl_don_toi_thieu || 0),
      vkl_giam_toi_da: promoData.vkl_giam_toi_da ?? null,
      vkl_ngay_bat_dau: promoData.vkl_ngay_bat_dau || today,
      vkl_ngay_ket_thuc: promoData.vkl_ngay_ket_thuc || nextYear,
      vkl_so_luong: promoData.vkl_so_luong ?? 100,
      vkl_da_su_dung: 0,
      vkl_trang_thai: promoData.vkl_trang_thai || 'active',
      vkl_ngay_tao: new Date().toISOString()
    };
    promos.push(newPromo);
    vklSetStorage('promotions', promos);
    void fetchBackendJson('/promotions', { method: 'POST', body: JSON.stringify(newPromo) });
    return newPromo;
  },
  deletePromotion: (id: number): boolean => {
    const promos = vklApi.getPromotions();
    const idx = promos.findIndex(p => p.vkl_ma_khuyen_mai === id);
    if (idx === -1) return false;
    promos[idx].vkl_trang_thai = 'inactive';
    vklSetStorage('promotions', promos);
    void fetchBackendJson(`/promotions/${id}`, { method: 'DELETE' });
    return true;
  },

  // 12. TƯ VẤN (vkl_tu_van)
  getConsultations: (): VklTuVan[] => {
    return vklGetStorage<VklTuVan[]>('consultations', VKL_INITIAL_CONSULTATIONS);
  },
  getConsultationById: (id: number): VklTuVan | undefined => {
    const list = vklApi.getConsultations();
    return list.find(c => c.vkl_ma_tu_van === id);
  },
  getConsultationsByUser: (userId?: number | null, phone?: string): VklTuVan[] => {
    const list = vklApi.getConsultations();
    const cleanPhone = phone ? phone.replace(/[^0-9]/g, '') : '';
    return list.filter(c => {
      if (userId && c.vkl_ma_nguoi_dung === userId) return true;
      if (cleanPhone && c.vkl_so_dien_thoai.replace(/[^0-9]/g, '') === cleanPhone) return true;
      return false;
    });
  },
  createConsultation: (data: {
    userId?: number | null;
    fullName: string;
    phone: string;
    email?: string;
    subject: string;
    content: string;
    specialistName?: string;
    preferredDate?: string;
    preferredTimeSlot?: string;
  }): VklTuVan => {
    const list = vklApi.getConsultations();
    const nextId = list.length > 0 ? Math.max(...list.map(c => c.vkl_ma_tu_van)) + 1 : 1;
    const randHex = Math.floor(100000 + Math.random() * 899999).toString(16).toUpperCase();
    const code = `TV-${randHex}`;

    const newConsultation: VklTuVan = {
      vkl_ma_tu_van: nextId,
      vkl_ma_yeu_cau: code,
      vkl_ma_nguoi_dung: data.userId || null,
      vkl_ho_ten: data.fullName.trim(),
      vkl_email: data.email?.trim() || null,
      vkl_so_dien_thoai: data.phone.trim(),
      vkl_chu_de: data.subject.trim(),
      vkl_noi_dung: data.content.trim(),
      vkl_trang_thai: 'new',
      vkl_phan_hoi: null,
      vkl_ngay_tao: new Date().toISOString(),
      vkl_chuyen_vien: data.specialistName,
      vkl_ngay_mong_muon: data.preferredDate,
      vkl_khung_gio_mong_muon: data.preferredTimeSlot
    };

    list.unshift(newConsultation);
    vklSetStorage('consultations', list);

    void fetchBackendJson('/consultations', {
      method: 'POST',
      body: JSON.stringify({
        vkl_ma_nguoi_dung: data.userId || null,
        vkl_ho_ten: newConsultation.vkl_ho_ten,
        vkl_email: newConsultation.vkl_email,
        vkl_so_dien_thoai: newConsultation.vkl_so_dien_thoai,
        vkl_chu_de: newConsultation.vkl_chu_de,
        vkl_noi_dung: newConsultation.vkl_noi_dung
      })
    });

    vklApi.addNotification({
      type: 'consultation',
      title: `Yêu cầu tư vấn mới #${code}`,
      desc: `${data.fullName} (${data.phone}) gửi yêu cầu: ${data.subject}`,
      customerName: data.fullName,
      consultationId: nextId
    });

    window.dispatchEvent(new CustomEvent('picklepro_consultations_updated', { detail: newConsultation }));
    return newConsultation;
  },
  updateConsultation: (id: number, update: Partial<VklTuVan>): VklTuVan => {
    const list = vklApi.getConsultations();
    const idx = list.findIndex(c => c.vkl_ma_tu_van === id);
    if (idx === -1) throw new Error(`Không tìm thấy yêu cầu tư vấn #${id}`);
    list[idx] = { ...list[idx], ...update, vkl_ngay_cap_nhat: new Date().toISOString() };
    vklSetStorage('consultations', list);
    void fetchBackendJson(`/consultations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        vkl_trang_thai: list[idx].vkl_trang_thai,
        vkl_phan_hoi: list[idx].vkl_phan_hoi ?? null
      })
    });
    window.dispatchEvent(new CustomEvent('picklepro_consultations_updated', { detail: list[idx] }));
    return list[idx];
  },
  deleteConsultation: (id: number): boolean => {
    const list = vklApi.getConsultations();
    const filtered = list.filter(c => c.vkl_ma_tu_van !== id);
    if (filtered.length === list.length) return false;
    vklSetStorage('consultations', filtered);
    void fetchBackendJson(`/consultations/${id}`, { method: 'DELETE' });
    window.dispatchEvent(new CustomEvent('picklepro_consultations_updated'));
    return true;
  },

  // THỐNG KÊ DASHBOARD (khớp /api/dashboard/overview)
  getDashboardOverview: () => {
    const courts = vklApi.getCourts();
    const bookings = vklApi.getBookings();
    const users = vklApi.getUsers();
    const payments = vklGetStorage<VklThanhToan[]>('payments', []);
    const maintenance = vklApi.getMaintenance();
    const promos = vklApi.getPromotions();
    const consultations = vklApi.getConsultations();

    const totalCourts = courts.length;
    const availableCourts = courts.filter(c => c.vkl_trang_thai === 'available').length;
    const activeMaintenance = maintenance.filter(m => m.vkl_trang_thai === 'scheduled' || m.vkl_trang_thai === 'in_progress').length;
    const totalCustomers = users.filter(u => u.vkl_vai_tro === 'customer').length;
    const totalBookings = bookings.length;
    const confirmedBookings = bookings.filter(b => b.vkl_trang_thai === 'confirmed').length;
    const completedBookings = bookings.filter(b => b.vkl_trang_thai === 'completed').length;
    const cancelledBookings = bookings.filter(b => b.vkl_trang_thai === 'cancelled').length;
    const activePromotions = promos.filter(p => p.vkl_trang_thai === 'active').length;
    const newConsultations = consultations.filter(c => c.vkl_trang_thai === 'new').length;

    const totalRevenue = payments
      .filter(p => p.vkl_trang_thai === 'paid')
      .reduce((sum, p) => sum + Number(p.vkl_so_tien || 0), 0);

    const onlineRevenue = payments
      .filter(p => p.vkl_trang_thai === 'paid' && (p.vkl_phuong_thuc === 'vietqr' || p.vkl_phuong_thuc === 'bank_transfer'))
      .reduce((sum, p) => sum + Number(p.vkl_so_tien || 0), 0);
    const directRevenue = payments
      .filter(p => p.vkl_trang_thai === 'paid' && p.vkl_phuong_thuc === 'cash')
      .reduce((sum, p) => sum + Number(p.vkl_so_tien || 0), 0);

    return {
      totalCourts,
      availableCourts,
      activeMaintenance,
      totalCustomers,
      totalBookings,
      confirmedBookings,
      completedBookings,
      cancelledBookings,
      activePromotions,
      newConsultations,
      totalRevenue,
      onlineRevenue,
      directRevenue
    };
  },

  // CÀI ĐẶT HỆ THỐNG
  getSettings: (): VklSystemSettings => {
    return vklGetStorage<VklSystemSettings>('settings', VKL_DEFAULT_SETTINGS);
  },
  saveSettings: (newSettings: Partial<VklSystemSettings>): VklSystemSettings => {
    const current = vklApi.getSettings();
    const updated: VklSystemSettings = { ...current, ...newSettings };
    vklSetStorage('settings', updated);
    try {
      window.dispatchEvent(new CustomEvent('picklepro_settings_updated', { detail: updated }));
    } catch {}
    return updated;
  },

  // THÔNG BÁO ADMIN
  getNotifications: (): VklAdminNotification[] => {
    return vklGetStorage<VklAdminNotification[]>('admin_notifications', VKL_INITIAL_ADMIN_NOTIFICATIONS);
  },
  addNotification: (notifData: {
    type?: 'new_booking' | 'payment' | 'vip_registration' | 'system' | 'consultation';
    title: string;
    desc: string;
    bookingId?: number;
    customerName?: string;
    courtName?: string;
    amount?: number;
    consultationId?: number;
  }): VklAdminNotification => {
    const list = vklApi.getNotifications();
    const nextId = list.length > 0 ? Math.max(...list.map(n => n.id)) + 1 : 1;
    const newNotif: VklAdminNotification = {
      id: nextId,
      type: notifData.type || 'system',
      title: notifData.title,
      desc: notifData.desc,
      time: 'Vừa xong',
      timestamp: Date.now(),
      isUnread: true,
      bookingId: notifData.bookingId,
      customerName: notifData.customerName,
      courtName: notifData.courtName,
      amount: notifData.amount,
      consultationId: notifData.consultationId
    };
    list.unshift(newNotif);
    vklSetStorage('admin_notifications', list);
    try {
      window.dispatchEvent(new CustomEvent('picklepro_new_notification', { detail: newNotif }));
      window.dispatchEvent(new CustomEvent('picklepro_notifications_updated'));
    } catch {}
    return newNotif;
  },
  markNotificationAsRead: (id: number): void => {
    const list = vklApi.getNotifications();
    const updated = list.map(n => n.id === id ? { ...n, isUnread: false } : n);
    vklSetStorage('admin_notifications', updated);
    try {
      window.dispatchEvent(new CustomEvent('picklepro_notifications_updated'));
    } catch {}
  },
  markAllNotificationsAsRead: (): void => {
    const list = vklApi.getNotifications();
    const updated = list.map(n => ({ ...n, isUnread: false }));
    vklSetStorage('admin_notifications', updated);
    try {
      window.dispatchEvent(new CustomEvent('picklepro_notifications_updated'));
    } catch {}
  },
  clearNotifications: (): void => {
    vklSetStorage('admin_notifications', []);
    try {
      window.dispatchEvent(new CustomEvent('picklepro_notifications_updated'));
    } catch {}
  }
};
