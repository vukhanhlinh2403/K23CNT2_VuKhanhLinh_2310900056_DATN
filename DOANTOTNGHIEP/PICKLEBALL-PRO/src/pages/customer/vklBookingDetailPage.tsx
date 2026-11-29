import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Calendar,
  Clock,
  MapPin,
  User,
  Phone,
  FileText,
  Printer,
  Home,
  QrCode,
  ShieldCheck,
  CreditCard
} from 'lucide-react';
import { useVklBooking } from '../../contexts/vklBookingContext';
import {
  vklFormatCurrency,
  vklFormatDate,
  vklGetPaymentStatusConfig,
  vklGetPaymentMethodConfig,
  vklGetBookingPayable,
  vklFormatPeriodLabel,
  vklFormatServiceUnit
} from '../../utils/vklhelpers';
import { vklApi } from '../../services/vklapi';
import { VklButton } from '../../components/common/vklButton';

interface VklBookingDetailPageProps {
  bookingId: number;
  bookingIds?: number[];
  onNavigate: (view: string) => void;
}

export const VklBookingDetailPage: React.FC<VklBookingDetailPageProps> = ({
  bookingId,
  bookingIds,
  onNavigate
}) => {
  const { bookings, courts } = useVklBooking();
  const [, setDetailTick] = useState(0);

  // Ánh xạ ID tạm ở client sang ID thật từ MySQL (nếu vừa tạo đơn xong)
  const resolvedIds = (bookingIds && bookingIds.length > 0 ? bookingIds : [bookingId]).map(id =>
    vklApi.resolveBookingId(id)
  );
  const resolvedPrimaryId = vklApi.resolveBookingId(bookingId);

  const targetBookings = bookingIds && bookingIds.length > 0
    ? resolvedIds.map(id => bookings.find(b => b.vkl_ma_lich_dat === id)).filter((b): b is NonNullable<typeof b> => Boolean(b))
    : [];
  const primaryBooking = targetBookings[0] || bookings.find(b => b.vkl_ma_lich_dat === resolvedPrimaryId || b.vkl_ma_lich_dat === bookingId) || bookings[0];
  const displayBookings = targetBookings.length > 0 ? targetBookings : (primaryBooking ? [primaryBooking] : []);

  const displayIdKey = displayBookings.map(b => b.vkl_ma_lich_dat).join(',');

  // Chủ động tải chi tiết giá, dịch vụ đi kèm và lịch sử vkl_lich_su_dat_san từ MySQL
  useEffect(() => {
    if (!displayIdKey) return;
    const ids = displayIdKey.split(',').map(Number).filter(Boolean);
    void Promise.all(ids.map(id => vklApi.fetchBookingDetailFromBackend(id))).then(() => {
      setDetailTick(t => t + 1);
    });
    const onSynced = () => setDetailTick(t => t + 1);
    window.addEventListener('picklepro_backend_synced', onSynced);
    return () => window.removeEventListener('picklepro_backend_synced', onSynced);
  }, [displayIdKey]);

  if (displayBookings.length === 0) return null;

  const isMultiBooking = displayBookings.length > 1;
  const uniqueCourtCount = new Set(displayBookings.map(b => b.vkl_ma_san)).size;
  const combinedPayable = displayBookings.reduce((sum, b) => sum + vklGetBookingPayable(b), 0);
  const combinedCourtFee = displayBookings.reduce((sum, b) => sum + Number(b.vkl_tong_tien || 0), 0);
  const combinedServiceFee = displayBookings.reduce((sum, b) => sum + Number(b.vkl_tien_dich_vu || 0), 0);
  const combinedDiscount = displayBookings.reduce((sum, b) => sum + Number(b.vkl_tien_giam || 0), 0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8 pb-20">
      {/* 1. Header Box */}
      <div className="text-center space-y-3">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center shadow-md">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          {uniqueCourtCount > 1
            ? `Đặt ${uniqueCourtCount} sân thành công!`
            : isMultiBooking
              ? `Đặt ${displayBookings.length} khung giờ thành công!`
              : 'Đặt sân thành công!'}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 max-w-lg mx-auto">
          {isMultiBooking
            ? `Cảm ơn bạn đã đặt ${uniqueCourtCount > 1 ? `${uniqueCourtCount} sân` : `${displayBookings.length} khung giờ`} cùng lúc tại PicklePro. Dưới đây là tổng hợp và mã vé chi tiết cho từng lịch đặt.`
            : 'Cảm ơn bạn đã đặt sân tại PicklePro. Dưới đây là thông tin chi tiết đặt sân và hóa đơn điện tử của bạn.'}
        </p>
      </div>

      {/* Multi-booking combined summary banner */}
      {isMultiBooking && (
        <div className="bg-gradient-to-r from-emerald-900 to-teal-900 text-white rounded-3xl p-6 shadow-lg flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] uppercase tracking-wider font-bold text-amber-300">
              Tổng hợp đơn đặt {uniqueCourtCount > 1 ? `${uniqueCourtCount} sân` : `${displayBookings.length} khung giờ`}
            </span>
            <h2 className="text-lg font-black text-white">
              {Array.from(new Set(displayBookings.map(b => courts.find(c => c.vkl_ma_san === b.vkl_ma_san)?.vkl_ten_san || `Sân ${b.vkl_ma_san}`))).join(' · ')}
            </h2>
            <p className="text-xs text-emerald-200">
              Tiền sân: {vklFormatCurrency(combinedCourtFee)}
              {combinedServiceFee > 0 ? ` · Dịch vụ: +${vklFormatCurrency(combinedServiceFee)}` : ''}
              {combinedDiscount > 0 ? ` · Giảm giá: -${vklFormatCurrency(combinedDiscount)}` : ''}
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs text-emerald-200 block">Tổng thanh toán cả đơn</span>
            <strong className="text-2xl font-black text-amber-300">{vklFormatCurrency(combinedPayable)}</strong>
          </div>
        </div>
      )}

      {/* 2. Ticket Cards */}
      {displayBookings.map((booking) => {
        const court = courts.find(c => c.vkl_ma_san === booking.vkl_ma_san);
        const paymentCfg = vklGetPaymentStatusConfig(booking.vkl_trang_thai_thanh_toan);
        const methodCfg = vklGetPaymentMethodConfig(booking.vkl_phuong_thuc_thanh_toan);
        const finalPayable = vklGetBookingPayable(booking);
        const priceBreakdowns = (booking.vkl_chi_tiet_gia && booking.vkl_chi_tiet_gia.length > 0)
          ? booking.vkl_chi_tiet_gia
          : vklApi.getBookingPriceBreakdown(booking.vkl_ma_lich_dat);
        const attachedServices = (booking.vkl_dich_vu_kem && booking.vkl_dich_vu_kem.length > 0)
          ? booking.vkl_dich_vu_kem
          : vklApi.getBookingServices(booking.vkl_ma_lich_dat);
        const bookingHistory = vklApi.getBookingHistory(booking.vkl_ma_lich_dat);

        return (
          <div key={booking.vkl_ma_lich_dat} className="bg-white rounded-3xl border border-gray-100 shadow-xl overflow-hidden">
        {/* Thanh mã đặt sân & trạng thái */}
        <div className="bg-slate-900 text-white p-4.5 sm:px-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-gray-400">Mã đặt sân:</span>
            <span className="text-base sm:text-lg font-mono font-black text-amber-400">
              #{booking.vkl_ma_dat_san}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${paymentCfg.color}`}>
              {paymentCfg.label}
            </span>
            <span className="text-xs text-slate-300 font-semibold bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
              {methodCfg.label}
            </span>
          </div>
        </div>

        {/* Gift announcement bar if present */}
        {booking.vkl_qua_tang && (
          <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white px-6 py-3 flex items-center justify-between gap-3 text-xs shadow-inner">
            <div className="flex items-center gap-2 font-bold">
              <span className="text-base animate-bounce">🎁</span>
              <span>Quà tặng đính kèm:</span>
              <span className="bg-white/20 px-2.5 py-0.5 rounded-full border border-white/30 text-white font-extrabold">
                {booking.vkl_qua_tang}
              </span>
            </div>
            <span className="text-[11px] text-emerald-100 font-medium hidden sm:inline">
              Nhận trực tiếp tại quầy check-in khi tới sân
            </span>
          </div>
        )}

        {/* 3 Columns Section matching Screenshot 4 */}
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-8 border-b border-gray-100 text-xs">
          {/* Column 1: Thông tin sân */}
          <div className="space-y-3">
            <h4 className="font-bold text-sm text-gray-900 border-b border-gray-100 pb-2 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emerald-600" />
              Thông tin sân
            </h4>
            <div className="space-y-1.5 text-gray-600">
              <p>
                <span className="text-gray-400">Tên sân:</span>{' '}
                <strong className="text-gray-900">{court?.vkl_ten_san || `Sân ${booking.vkl_ma_san}`}</strong>
              </p>
              <p>
                <span className="text-gray-400">Địa chỉ:</span>{' '}
                <span>{court?.vkl_dia_chi || '123 Đường Láng, Đống Đa, Hà Nội'}</span>
              </p>
              <p>
                <span className="text-gray-400">Mô tả:</span>{' '}
                <span>{court?.vkl_mo_ta || 'Sân trong nhà, mặt sàn chất lượng cao, đèn LED hiện đại.'}</span>
              </p>
              <p>
                <span className="text-gray-400">Loại sân:</span>{' '}
                <strong className="text-emerald-700">{court?.vkl_loai_san === 'indoor' ? 'Trong nhà' : 'Ngoài trời'}</strong>
              </p>
            </div>
          </div>

          {/* Column 2: Thông tin lịch đặt */}
          <div className="space-y-3">
            <h4 className="font-bold text-sm text-gray-900 border-b border-gray-100 pb-2 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-emerald-600" />
              Thông tin lịch đặt
            </h4>
            <div className="space-y-1.5 text-gray-600">
              <p>
                <span className="text-gray-400">Ngày đặt:</span>{' '}
                <strong className="text-gray-900">{vklFormatDate(booking.vkl_ngay_dat)}</strong>
              </p>
              <p>
                <span className="text-gray-400">Sân số:</span>{' '}
                <strong className="text-gray-900">{court?.vkl_so_san || booking.vkl_ma_san} (Pickleball)</strong>
              </p>
              <p>
                <span className="text-gray-400">Thời gian:</span>{' '}
                <strong className="text-emerald-700">{booking.vkl_gio_bat_dau} - {booking.vkl_gio_ket_thuc}</strong> ({booking.vkl_tong_gio} giờ)
              </p>
              <p>
                <span className="text-gray-400">Đối tượng:</span>{' '}
                <span>{booking.vkl_doi_tuong}</span>
              </p>
              <p className="pt-1">
                <span className="text-gray-400">Tiền thuê sân:</span>{' '}
                <strong className="text-gray-900">
                  {vklFormatCurrency(booking.vkl_tong_tien)}
                </strong>
              </p>
              {booking.vkl_tien_dich_vu > 0 && (
                <p>
                  <span className="text-gray-400">Tiền dịch vụ:</span>{' '}
                  <strong className="text-sky-700">+{vklFormatCurrency(booking.vkl_tien_dich_vu)}</strong>
                </p>
              )}
              {booking.vkl_tien_giam > 0 && (
                <p>
                  <span className="text-gray-400">
                    Giảm giá {booking.vkl_ma_khuyen_mai_code ? `(${booking.vkl_ma_khuyen_mai_code})` : ''}:
                  </span>{' '}
                  <strong className="text-rose-600">-{vklFormatCurrency(booking.vkl_tien_giam)}</strong>
                </p>
              )}
              <p className="pt-1 border-t border-gray-100">
                <span className="text-gray-500 font-semibold">Tổng thanh toán:</span>{' '}
                <strong className="text-base font-black text-emerald-700">
                  {vklFormatCurrency(finalPayable)}
                </strong>
              </p>
            </div>
          </div>

          {/* Cột 3: Thông tin người đặt & Check-in */}
          <div className="space-y-3">
            <h4 className="font-bold text-sm text-gray-900 border-b border-gray-100 pb-2 flex items-center gap-1.5">
              <User className="w-4 h-4 text-emerald-600" />
              Thông tin người đặt
            </h4>
            <div className="space-y-1.5 text-gray-600">
              <p>
                <span className="text-gray-400">Tên người đặt:</span>{' '}
                <strong className="text-gray-900">{booking.vkl_ten_nguoi_dat}</strong>
              </p>
              <p>
                <span className="text-gray-400">Số ĐT:</span>{' '}
                <strong className="text-gray-900">{booking.vkl_sdt_nguoi_dat}</strong>
              </p>
              <p>
                <span className="text-gray-400">Ghi chú:</span>{' '}
                <span>{booking.vkl_ghi_chu || 'Không có ghi chú'}</span>
              </p>
              {booking.vkl_qua_tang && (
                <div className="pt-2">
                  <span className="text-[10px] text-emerald-700 font-bold block mb-1">🎁 Quà tặng kèm theo:</span>
                  <div className="inline-block bg-emerald-50 text-emerald-800 border border-emerald-200 p-2 rounded-xl text-[11px] font-bold">
                    {booking.vkl_qua_tang}
                  </div>
                </div>
              )}
              <div className="pt-2">
                <span className="text-[10px] text-gray-400 block mb-1">Mã Check-in quầy sân:</span>
                <div className="inline-block bg-gray-100 p-2 rounded-xl font-mono text-[11px] font-bold tracking-widest text-slate-800">
                  QR-{booking.vkl_ma_dat_san}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Chi tiết giá theo khung buổi, Dịch vụ kèm theo & Lịch sử trạng thái */}
        {(priceBreakdowns.length > 0 || attachedServices.length > 0 || bookingHistory.length > 0) && (
          <div className="p-6 sm:p-8 border-b border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs bg-slate-50/60">
            {priceBreakdowns.length > 0 && (
              <div className="space-y-2.5 bg-white p-4 rounded-2xl border border-gray-100">
                <h5 className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-emerald-600" />
                  Chi tiết giá theo khung giờ
                </h5>
                <div className="space-y-1.5">
                  {priceBreakdowns.map((br, idx) => (
                    <div key={br.vkl_ma_chi_tiet_gia || idx} className="flex items-center justify-between text-gray-600 py-1 border-b border-dashed border-gray-100 last:border-0">
                      <div>
                        <span className="font-semibold text-slate-800">{vklFormatPeriodLabel(br.vkl_buoi)}</span>
                        <span className="text-[11px] text-gray-400 block">
                          {br.vkl_gio_bat_dau.slice(0, 5)} - {br.vkl_gio_ket_thuc.slice(0, 5)} ({br.vkl_so_gio}h × {vklFormatCurrency(br.vkl_don_gia)})
                        </span>
                      </div>
                      <strong className="text-emerald-700">{vklFormatCurrency(br.vkl_thanh_tien)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {attachedServices.length > 0 && (
              <div className="space-y-2.5 bg-white p-4 rounded-2xl border border-gray-100">
                <h5 className="font-bold text-slate-900 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-sky-600" />
                  Dịch vụ đi kèm
                </h5>
                <div className="space-y-1.5">
                  {attachedServices.map((sv, idx) => (
                    <div key={sv.vkl_ma_chi_tiet_dich_vu || idx} className="flex items-center justify-between text-gray-600 py-1 border-b border-dashed border-gray-100 last:border-0">
                      <div>
                        <span className="font-semibold text-slate-800">{sv.vkl_ten_dich_vu || `Dịch vụ #${sv.vkl_ma_dich_vu}`}</span>
                        <span className="text-[11px] text-gray-400 block">
                          {sv.vkl_so_luong} {vklFormatServiceUnit(sv.vkl_don_vi || 'lan')} × {vklFormatCurrency(sv.vkl_don_gia)}
                        </span>
                      </div>
                      <strong className="text-sky-700">{vklFormatCurrency(sv.vkl_thanh_tien)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {bookingHistory.length > 0 && (
              <div className="md:col-span-2 space-y-2.5 bg-white p-4 rounded-2xl border border-gray-100">
                <h5 className="font-bold text-slate-900 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-amber-600" />
                  Lịch sử cập nhật đơn đặt
                </h5>
                <div className="space-y-1.5">
                  {bookingHistory.map((h) => (
                    <div key={h.vkl_ma_lich_su} className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-600 py-1 border-b border-dashed border-gray-100 last:border-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">
                          {h.vkl_trang_thai_cu ? `${h.vkl_trang_thai_cu} → ` : ''}{h.vkl_trang_thai_moi}
                        </span>
                        <span>{h.vkl_ghi_chu || 'Cập nhật trạng thái'}</span>
                      </div>
                      <span className="text-gray-400">
                        Bởi <strong>{h.vkl_nguoi_thuc_hien}</strong> • {new Date(h.vkl_thoi_gian).toLocaleString('vi-VN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. Notice Section from Screenshot 4 */}
        <div className="p-6 sm:p-8 bg-amber-50/60 text-xs text-gray-700 space-y-2">
          <h5 className="font-bold text-amber-900 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-amber-600" />
            Lưu ý cho người đặt:
          </h5>
          <ul className="space-y-1 text-gray-600 list-disc list-inside">
            <li>Vui lòng đến trước giờ chơi ít nhất 15 phút để khởi động và hoàn tất check-in.</li>
            <li>Mang theo CCCD / giấy tờ tùy thân hoặc số điện thoại để đối chiếu mã vé.</li>
            <li>Không mang giày đế đen hoặc giày đinh lên sân; vui lòng giữ gìn vệ sinh chung.</li>
            <li>Có thể đổi hoặc hủy lịch theo quy định (ít nhất 2 giờ trước giờ đặt lịch).</li>
            <li>
              Mọi thắc mắc hoặc cần hỗ trợ đặt lịch cố định, vui lòng liên hệ hotline:{' '}
              <strong className="text-emerald-700">0913.315.346</strong>
            </li>
          </ul>
        </div>
      </div>
        );
      })}

      {/* 4. Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-4">
        <VklButton
          variant="primary"
          onClick={() => onNavigate('home')}
          icon={<Home className="w-4 h-4" />}
          className="px-6 py-3"
        >
          Về trang chủ
        </VklButton>
        <VklButton
          variant="outline"
          onClick={() => onNavigate('my-bookings')}
          icon={<Calendar className="w-4 h-4" />}
        >
          Xem lịch sử đặt sân
        </VklButton>
        <VklButton
          variant="secondary"
          onClick={() => window.print()}
          icon={<Printer className="w-4 h-4" />}
        >
          In phiếu xác nhận
        </VklButton>
      </div>
    </div>
  );
};
