import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Clock,
  MapPin
} from 'lucide-react';
import { useVklBooking } from '../../contexts/vklBookingContext';
import { useVklAuth } from '../../contexts/vklAuthContext';
import {
  vklFormatCurrency,
  vklFormatDate,
  vklGetBookingStatusConfig,
  vklGetPaymentStatusConfig,
  vklGetPaymentMethodConfig,
  vklGetBookingPayable,
  vklCalculateSlotPricing
} from '../../utils/vklhelpers';
import { vklApi } from '../../services/vklapi';
import { VklButton } from '../../components/common/vklButton';
import { BookingStatus, VklLichDatSan } from '../../types/vkltypes';

interface VklMyBookingsPageProps {
  onNavigate: (view: string, param?: any) => void;
  onViewBookingDetail: (bookingId: number) => void;
  onPayBooking: (bookingId: number) => void;
}

export const VklMyBookingsPage: React.FC<VklMyBookingsPageProps> = ({
  onNavigate,
  onViewBookingDetail,
  onPayBooking
}) => {
  const { bookings, courts, pricing, cancelBooking, rescheduleBooking, refreshData } = useVklBooking();
  const { currentUser, isAuthenticated } = useVklAuth();
  const [activeTab, setActiveTab] = useState<'all' | BookingStatus>('all');
  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null);
  const [syncWarning, setSyncWarning] = useState<string>(() => vklApi.getBackendSyncWarning());
  const [, setSyncTick] = useState(0);

  // Tự động đồng bộ ngầm danh sách đơn và lịch sử từ MySQL mỗi khi mở trang Lịch Sử Đặt Sân
  useEffect(() => {
    let mounted = true;
    const runSilentSync = async () => {
      await vklApi.syncWithBackend();
      if (!mounted) return;
      refreshData();
      setSyncWarning(vklApi.getBackendSyncWarning());
      setSyncTick(t => t + 1);
    };
    void runSilentSync();
    const onSynced = () => {
      if (!mounted) return;
      setSyncWarning(vklApi.getBackendSyncWarning());
      setSyncTick(t => t + 1);
    };
    window.addEventListener('picklepro_backend_synced', onSynced);
    return () => {
      mounted = false;
      window.removeEventListener('picklepro_backend_synced', onSynced);
    };
  }, [refreshData]);

  // State tạm thời cho chức năng Đổi lịch / Đổi sân (không thêm cột vào CSDL)
  const [rescheduleTarget, setRescheduleTarget] = useState<VklLichDatSan | null>(null);
  const [newCourtId, setNewCourtId] = useState<number>(1);
  const [newDate, setNewDate] = useState<string>('');
  const [newStartTime, setNewStartTime] = useState<string>('08:00');
  const [newEndTime, setNewEndTime] = useState<string>('10:00');
  const [rescheduleReason, setRescheduleReason] = useState<string>('');
  const [rescheduleError, setRescheduleError] = useState<string>('');
  const [rescheduleNotice, setRescheduleNotice] = useState<string>('');

  // Lấy ngày hôm nay theo giờ địa phương để chặn đổi lịch về ngày đã qua
  const todayStr = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();

  // Danh sách khung giờ hoạt động từ 06:00 đến 22:00
  const startHours = useMemo(() => Array.from({ length: 16 }, (_, i) => `${String(6 + i).padStart(2, '0')}:00`), []);
  const endHours = useMemo(() => Array.from({ length: 16 }, (_, i) => `${String(7 + i).padStart(2, '0')}:00`), []);

  // Kiểm tra điều kiện đăng nhập sau khi đã khai báo đầy đủ các hook
  const cleanUserPhone = (currentUser?.vkl_so_dien_thoai || '').replace(/[^0-9]/g, '');
  const currentUserId = currentUser ? Number(currentUser.vkl_ma_nguoi_dung) : null;

  // Lọc đơn đặt theo tài khoản hiện tại (Admin xem được toàn bộ)
  const userBookings = currentUser
    ? bookings.filter(b => {
        if (currentUser.vkl_vai_tro === 'admin') return true;
        if (
          currentUserId !== null &&
          b.vkl_ma_nguoi_dung !== null &&
          b.vkl_ma_nguoi_dung !== undefined &&
          Number(b.vkl_ma_nguoi_dung) === currentUserId
        ) {
          return true;
        }
        if (
          currentUser.vkl_email &&
          b.vkl_email_nguoi_dat &&
          b.vkl_email_nguoi_dat.toLowerCase() === currentUser.vkl_email.toLowerCase()
        ) {
          return true;
        }
        const cleanBookingPhone = (b.vkl_sdt_nguoi_dat || '').replace(/[^0-9]/g, '');
        if (cleanUserPhone && cleanBookingPhone && cleanBookingPhone === cleanUserPhone) {
          return true;
        }
        return false;
      })
    : [];

  const filtered = userBookings.filter(b => {
    if (activeTab === 'all') return true;
    return b.vkl_trang_thai === activeTab;
  });

  const handleConfirmCancel = async () => {
    if (!confirmCancelId) return;
    await cancelBooking(confirmCancelId);
    setConfirmCancelId(null);
  };

  // Mở modal đổi lịch và điền sẵn thông tin đơn hiện tại
  const openRescheduleModal = (booking: VklLichDatSan) => {
    setRescheduleTarget(booking);
    setNewCourtId(booking.vkl_ma_san);
    setNewDate(booking.vkl_ngay_dat >= todayStr ? booking.vkl_ngay_dat : todayStr);
    setNewStartTime(booking.vkl_gio_bat_dau.slice(0, 5));
    setNewEndTime(booking.vkl_gio_ket_thuc.slice(0, 5));
    setRescheduleReason('');
    setRescheduleError('');
  };

  // Tính kiểm tra tình trạng trống & chênh lệch giá theo thời gian thực khi chọn lịch mới (khai báo trước mọi lệnh return sớm)
  const reschedulePreview = useMemo(() => {
    if (!rescheduleTarget || !newDate) return null;

    const startH = parseInt(newStartTime.split(':')[0], 10);
    const endH = parseInt(newEndTime.split(':')[0], 10);
    if (newDate < todayStr) {
      return { valid: false, reason: 'Không thể chọn ngày đã qua trong quá khứ', newPayable: 0, priceDiff: 0 };
    }
    if (Number.isNaN(startH) || Number.isNaN(endH) || endH <= startH) {
      return { valid: false, reason: 'Giờ kết thúc phải sau giờ bắt đầu', newPayable: 0, priceDiff: 0 };
    }

    const targetCourt = courts.find(c => c.vkl_ma_san === newCourtId);
    if (!targetCourt || targetCourt.vkl_trang_thai !== 'available') {
      return { valid: false, reason: 'Sân đã chọn hiện đang bảo trì hoặc tạm ngưng', newPayable: 0, priceDiff: 0 };
    }

    const maint = vklApi.isSlotInMaintenance(newCourtId, newDate, newStartTime, newEndTime);
    if (maint) {
      return { valid: false, reason: `Trùng lịch bảo trì: ${maint.vkl_tieu_de}`, newPayable: 0, priceDiff: 0 };
    }

    const overlapped = bookings.some(b => {
      if (b.vkl_ma_lich_dat === rescheduleTarget.vkl_ma_lich_dat) return false;
      if (b.vkl_ma_san !== newCourtId || b.vkl_ngay_dat !== newDate) return false;
      if (!['pending', 'confirmed'].includes(b.vkl_trang_thai)) return false;
      return !(newEndTime <= b.vkl_gio_bat_dau.slice(0, 5) || newStartTime >= b.vkl_gio_ket_thuc.slice(0, 5));
    });
    if (overlapped) {
      return { valid: false, reason: 'Khung giờ trên sân này đã có người đặt', newPayable: 0, priceDiff: 0 };
    }

    const isSameSlot =
      newCourtId === rescheduleTarget.vkl_ma_san &&
      newDate === rescheduleTarget.vkl_ngay_dat &&
      newStartTime === rescheduleTarget.vkl_gio_bat_dau.slice(0, 5) &&
      newEndTime === rescheduleTarget.vkl_gio_ket_thuc.slice(0, 5);

    const calc = vklCalculateSlotPricing(newDate, newStartTime, newEndTime, pricing);
    const oldCourtTotal = Number(rescheduleTarget.vkl_tong_tien || 0);
    const oldDiscount = Number(rescheduleTarget.vkl_tien_giam || 0);
    const serviceFee = Number(rescheduleTarget.vkl_tien_dich_vu || 0);
    const oldPayable = vklGetBookingPayable(rescheduleTarget);
    const ratio = oldCourtTotal > 0 ? oldDiscount / oldCourtTotal : 0;
    const newDiscount = oldDiscount > 0 ? Math.min(calc.totalAmount, Math.round(calc.totalAmount * ratio)) : 0;
    const newPayable = Math.max(0, calc.totalAmount + serviceFee - newDiscount);
    const priceDiff = newPayable - oldPayable;

    if (isSameSlot) {
      return { valid: false, reason: 'Vui lòng chọn sân, ngày hoặc khung giờ khác với lịch hiện tại', newPayable, priceDiff: 0 };
    }

    return {
      valid: true,
      reason: 'Sân còn trống và sẵn sàng đổi lịch',
      newPayable,
      priceDiff,
      newCourtFee: calc.totalAmount,
      totalHours: calc.totalHours
    };
  }, [rescheduleTarget, newCourtId, newDate, newStartTime, newEndTime, courts, bookings, pricing, todayStr]);

  if (!isAuthenticated || !currentUser) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-3xl border border-gray-100 shadow-xl text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-amber-500 mx-auto" />
        <h3 className="text-xl font-bold text-gray-900">Vui lòng đăng nhập</h3>
        <p className="text-xs text-gray-500">
          Bạn cần đăng nhập tài khoản để xem lại danh sách và trạng thái các lịch đã đặt sân.
        </p>
        <VklButton variant="primary" className="w-full py-2.5" onClick={() => onNavigate('login')}>
          Đăng nhập ngay
        </VklButton>
      </div>
    );
  }

  const handleConfirmReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setRescheduleError('');

    const res = await rescheduleBooking({
      bookingId: rescheduleTarget.vkl_ma_lich_dat,
      newCourtId,
      newDate,
      newStartTime,
      newEndTime,
      reason: rescheduleReason,
      actor: currentUser.vkl_ho_ten || 'customer'
    });

    if (!res.success) {
      setRescheduleError(res.message);
      return;
    }

    const targetCourtName = courts.find(c => c.vkl_ma_san === newCourtId)?.vkl_ten_san || `Sân ${newCourtId}`;
    setRescheduleNotice(
      `Đã đổi lịch đơn #${rescheduleTarget.vkl_ma_dat_san} sang ${targetCourtName} (${vklFormatDate(newDate)}, ${newStartTime} - ${newEndTime}) thành công!`
    );
    setRescheduleTarget(null);
    setTimeout(() => setRescheduleNotice(''), 5000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 pb-20">
      {/* Tiêu đề trang */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2.5 py-1 rounded-md block w-fit mb-1">
            Quản lý lịch cá nhân
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Lịch Sử Đặt Sân</h1>
          <p className="text-xs text-gray-500 mt-1">
            Theo dõi tình trạng đơn đặt, thanh toán QR và xem hóa đơn điện tử chi tiết
          </p>
        </div>

        <button
          onClick={() => onNavigate('booking-visual')}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition-all cursor-pointer flex items-center gap-2"
        >
          <Calendar className="w-4 h-4" />
          <span>Đặt thêm sân mới</span>
        </button>
      </div>

      {/* Cảnh báo khi phiên CSDL hết hạn, chưa có token hoặc MySQL từ chối lưu */}
      {syncWarning && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{syncWarning}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate('login')}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
            >
              Đăng nhập lại
            </button>
            <button
              onClick={() => {
                vklApi.clearBackendSyncWarning();
                setSyncWarning('');
              }}
              className="px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-100 font-bold cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* Thông báo đổi lịch thành công */}
      {rescheduleNotice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{rescheduleNotice}</span>
        </div>
      )}

      {/* Bộ lọc trạng thái */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-3">
        {[
          { id: 'all', label: 'Tất cả' },
          { id: 'confirmed', label: 'Đã xác nhận' },
          { id: 'pending', label: 'Chờ xác nhận' },
          { id: 'completed', label: 'Đã hoàn tất' },
          { id: 'cancelled', label: 'Đã hủy' }
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === t.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Bảng danh sách đơn đặt */}
      {filtered.length > 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/80 border-b border-gray-100 text-gray-500 uppercase tracking-wider text-[11px] font-bold">
                <tr>
                  <th className="py-4 px-5">Mã đặt sân</th>
                  <th className="py-4 px-5">Ngày đặt</th>
                  <th className="py-4 px-5">Sân & Lưu ý</th>
                  <th className="py-4 px-5">Thời gian</th>
                  <th className="py-4 px-5">Tổng tiền</th>
                  <th className="py-4 px-5">Phương thức & Trạng thái</th>
                  <th className="py-4 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((b) => {
                  const court = courts.find(c => c.vkl_ma_san === b.vkl_ma_san);
                  const statusCfg = vklGetBookingStatusConfig(b.vkl_trang_thai);
                  const payCfg = vklGetPaymentStatusConfig(b.vkl_trang_thai_thanh_toan);
                  const methodCfg = vklGetPaymentMethodConfig(b.vkl_phuong_thuc_thanh_toan);
                  const isActive = b.vkl_trang_thai === 'confirmed' || b.vkl_trang_thai === 'pending';
                  const bookingHistory = vklApi.getBookingHistory(b.vkl_ma_lich_dat);
                  const latestHistory = bookingHistory[0];

                  return (
                    <tr key={b.vkl_ma_lich_dat} className="hover:bg-gray-50/60 transition-colors">
                      {/* Mã đặt sân */}
                      <td className="py-4 px-5 font-mono font-bold text-slate-900">
                        {b.vkl_ma_dat_san}
                      </td>

                      {/* Ngày đặt */}
                      <td className="py-4 px-5 font-semibold text-gray-700">
                        {vklFormatDate(b.vkl_ngay_dat)}
                      </td>

                      {/* Sân & quà tặng */}
                      <td className="py-4 px-5 space-y-1">
                        <span className="font-bold text-gray-900 block">
                          {court?.vkl_ten_san || `Sân ${b.vkl_ma_san}`}
                        </span>
                        <span className="text-[11px] text-gray-400 block">
                          {court?.vkl_dia_chi || '123 Đường Láng'}
                        </span>
                        {b.vkl_qua_tang && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            🎁 {b.vkl_qua_tang}
                          </span>
                        )}
                        {b.vkl_doi_lich_tam && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            🔄 Đã đổi từ {b.vkl_doi_lich_tam.san_cu} ({vklFormatDate(b.vkl_doi_lich_tam.ngay_cu)} {b.vkl_doi_lich_tam.gio_cu})
                          </span>
                        )}
                      </td>

                      {/* Giờ chơi */}
                      <td className="py-4 px-5 font-semibold text-emerald-700">
                        {b.vkl_gio_bat_dau} - {b.vkl_gio_ket_thuc}
                      </td>

                      {/* Giá tiền */}
                      <td className="py-4 px-5 font-bold text-slate-900">
                        <span className="block">{vklFormatCurrency(vklGetBookingPayable(b))}</span>
                        {b.vkl_tien_giam > 0 && (
                          <span className="text-[10px] text-emerald-600 font-semibold block">
                            Đã giảm -{vklFormatCurrency(b.vkl_tien_giam)}
                          </span>
                        )}
                        {b.vkl_tien_dich_vu > 0 && (
                          <span className="text-[10px] text-blue-600 font-semibold block">
                            +DV {vklFormatCurrency(b.vkl_tien_dich_vu)}
                          </span>
                        )}
                      </td>

                      {/* Trạng thái & lịch sử từ bảng vkl_lich_su_dat_san */}
                      <td className="py-4 px-5 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${statusCfg.color}`}>
                            {statusCfg.label}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${payCfg.color}`}>
                            {payCfg.label}
                          </span>
                        </div>
                        <span className="text-[10px] text-gray-500 block">
                          Hình thức: {methodCfg.shortLabel}
                        </span>
                        {latestHistory && (
                          <span className="text-[10px] text-slate-500 block">
                            Lịch sử ({bookingHistory.length}): {latestHistory.vkl_ghi_chu || latestHistory.vkl_trang_thai_moi}
                          </span>
                        )}
                      </td>

                      {/* Thao tác */}
                      <td className="py-4 px-5 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            onClick={() => onViewBookingDetail(b.vkl_ma_lich_dat)}
                            className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-700 font-bold hover:bg-gray-100 transition-colors cursor-pointer text-xs"
                            title="Xem chi tiết & hóa đơn"
                          >
                            Chi tiết
                          </button>

                          {isActive && b.vkl_trang_thai_thanh_toan === 'unpaid' && (
                            <button
                              onClick={() => onPayBooking(b.vkl_ma_lich_dat)}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold transition-colors cursor-pointer text-xs"
                            >
                              Thanh toán QR
                            </button>
                          )}

                          {isActive && b.vkl_ngay_dat >= todayStr && (
                            <button
                              onClick={() => openRescheduleModal(b)}
                              className="px-2.5 py-1.5 rounded-lg border border-emerald-200 text-emerald-700 font-bold hover:bg-emerald-50 transition-colors cursor-pointer text-xs inline-flex items-center gap-1"
                              title="Đổi sang sân khác hoặc khung giờ/ngày khác"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Đổi lịch</span>
                            </button>
                          )}

                          {isActive && (
                            <button
                              onClick={() => setConfirmCancelId(b.vkl_ma_lich_dat)}
                              className="px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 font-bold hover:bg-rose-50 transition-colors cursor-pointer text-xs"
                            >
                              Hủy
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 space-y-4">
          <Calendar className="w-12 h-12 text-gray-300 mx-auto" />
          <h4 className="text-base font-bold text-gray-700">Chưa có lịch đặt nào ở mục này</h4>
          <p className="text-xs text-gray-400">
            Hãy bắt đầu đặt sân PicklePro ngay để trải nghiệm những giờ tập luyện thể thao hào hứng!
          </p>
          <VklButton variant="primary" size="md" onClick={() => onNavigate('booking-visual')}>
            Đặt sân ngay
          </VklButton>
        </div>
      )}

      {/* Modal xác nhận hủy đơn */}
      {confirmCancelId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 border border-gray-100 shadow-2xl">
            <h4 className="text-base font-black text-gray-900">Xác nhận hủy lịch đặt sân?</h4>
            <p className="text-xs text-gray-600">
              Sau khi hủy, khung giờ này sẽ được mở lại cho người chơi khác. Bạn có chắc chắn muốn hủy đơn này không?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmCancelId(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer"
              >
                Giữ lại đơn
              </button>
              <button
                onClick={handleConfirmCancel}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Đồng ý hủy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Đổi Lịch / Đổi Sân trực tiếp */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <form
            onSubmit={handleConfirmReschedule}
            className="bg-white rounded-3xl p-6 max-w-lg w-full space-y-4 border border-gray-100 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block">
                  Đổi lịch & Đổi sân đặt
                </span>
                <h4 className="text-lg font-black text-slate-900">
                  Đơn #{rescheduleTarget.vkl_ma_dat_san}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="text-xs font-bold text-gray-400 hover:text-gray-700 px-2 py-1 rounded-lg cursor-pointer"
              >
                Đóng
              </button>
            </div>

            {/* Thông tin lịch cũ */}
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Lịch hiện tại:</span>
                <strong className="text-slate-900">
                  {courts.find(c => c.vkl_ma_san === rescheduleTarget.vkl_ma_san)?.vkl_ten_san || `Sân ${rescheduleTarget.vkl_ma_san}`}
                </strong>
              </div>
              <div className="flex items-center justify-between text-gray-600">
                <span>Thời gian cũ:</span>
                <span>
                  {vklFormatDate(rescheduleTarget.vkl_ngay_dat)} • {rescheduleTarget.vkl_gio_bat_dau.slice(0, 5)} - {rescheduleTarget.vkl_gio_ket_thuc.slice(0, 5)}
                </span>
              </div>
              <div className="flex items-center justify-between text-gray-600">
                <span>Tổng tiền hiện tại:</span>
                <strong className="text-emerald-700">{vklFormatCurrency(vklGetBookingPayable(rescheduleTarget))}</strong>
              </div>
            </div>

            {/* Chọn sân, ngày và khung giờ mới */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold text-gray-700 mb-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Sân mới
                </label>
                <select
                  value={newCourtId}
                  onChange={(e) => setNewCourtId(Number(e.target.value))}
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-emerald-600"
                >
                  {courts
                    .filter(c => c.vkl_trang_thai === 'available')
                    .map(c => (
                      <option key={c.vkl_ma_san} value={c.vkl_ma_san}>
                        {c.vkl_ten_san} ({c.vkl_loai_san === 'indoor' ? 'Trong nhà' : 'Ngoài trời'})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-gray-700 mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600" /> Ngày mới
                </label>
                <input
                  type="date"
                  min={todayStr}
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value >= todayStr ? e.target.value : todayStr)}
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-emerald-600"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-gray-700 mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-emerald-600" /> Giờ bắt đầu
                </label>
                <select
                  value={newStartTime}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewStartTime(val);
                    const sh = parseInt(val.split(':')[0], 10);
                    const eh = parseInt(newEndTime.split(':')[0], 10);
                    if (eh <= sh) {
                      setNewEndTime(`${String(Math.min(22, sh + 1)).padStart(2, '0')}:00`);
                    }
                  }}
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-emerald-600"
                >
                  {startHours.map(h => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-gray-700 mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-emerald-600" /> Giờ kết thúc
                </label>
                <select
                  value={newEndTime}
                  onChange={(e) => setNewEndTime(e.target.value)}
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-emerald-600"
                >
                  {endHours.map(h => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Lý do đổi lịch (tùy chọn)
              </label>
              <input
                type="text"
                value={rescheduleReason}
                onChange={(e) => setRescheduleReason(e.target.value)}
                placeholder="VD: Đổi sang giờ tối cho mát / Thêm người chơi..."
                className="w-full text-xs px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-emerald-600"
              />
            </div>

            {/* Hiển thị tình trạng trống & chênh lệch giá tự động */}
            {reschedulePreview && (
              <div
                className={`p-3 rounded-2xl border text-xs space-y-1 ${
                  reschedulePreview.valid
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                <p className="font-bold">{reschedulePreview.reason}</p>
                {reschedulePreview.valid && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-emerald-200/70">
                    <span>
                      Tổng tiền mới ({reschedulePreview.totalHours}h):{' '}
                      <strong className="text-emerald-700">{vklFormatCurrency(reschedulePreview.newPayable)}</strong>
                    </span>
                    <span className="font-bold">
                      Chênh lệch:{' '}
                      {reschedulePreview.priceDiff === 0
                        ? 'Không đổi (0₫)'
                        : reschedulePreview.priceDiff > 0
                        ? `+${vklFormatCurrency(reschedulePreview.priceDiff)}`
                        : vklFormatCurrency(reschedulePreview.priceDiff)}
                    </span>
                  </div>
                )}
              </div>
            )}

            {rescheduleError && (
              <p className="text-xs font-bold text-rose-600">{rescheduleError}</p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={!reschedulePreview?.valid}
                className={`px-5 py-2 rounded-xl text-xs font-bold text-white transition-all ${
                  reschedulePreview?.valid
                    ? 'bg-emerald-600 hover:bg-emerald-700 cursor-pointer shadow-sm'
                    : 'bg-gray-300 cursor-not-allowed'
                }`}
              >
                Xác nhận đổi lịch
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

