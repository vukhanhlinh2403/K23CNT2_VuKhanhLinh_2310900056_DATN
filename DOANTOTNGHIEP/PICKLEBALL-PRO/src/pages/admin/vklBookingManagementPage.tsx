import React, { useState, useEffect } from 'react';
import {
  Search,
  Eye,
  Plus,
  Trash2,
  Clock,
  FileText,
  Package
} from 'lucide-react';
import { useVklBooking } from '../../contexts/vklBookingContext';
import {
  vklFormatCurrency,
  vklFormatDate,
  vklGetBookingStatusConfig,
  vklGetPaymentStatusConfig,
  vklGetPaymentMethodConfig,
  vklGetBookingPayable,
  vklFormatPeriodLabel,
  vklFormatServiceUnit
} from '../../utils/vklhelpers';
import { vklApi } from '../../services/vklapi';
import { BookingStatus, PaymentStatus, VklLichDatSan } from '../../types/vkltypes';
import { VklModal } from '../../components/common/vklModal';

export const VklBookingManagementPage: React.FC = () => {
  const {
    bookings,
    courts,
    updateBookingStatus,
    updatePaymentStatus,
    refreshData
  } = useVklBooking();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentStatus>('all');
  const [detailBookingId, setDetailBookingId] = useState<number | null>(null);
  const [, setDetailTick] = useState(0);
  const [addServiceId, setAddServiceId] = useState<number>(() => vklApi.getServices()[0]?.vkl_ma_dich_vu || 1);
  const [addServiceQty, setAddServiceQty] = useState<number>(1);

  // Tải chi tiết giá, dịch vụ & lịch sử vkl_lich_su_dat_san trực tiếp từ MySQL khi Admin mở modal chi tiết
  useEffect(() => {
    if (!detailBookingId) return;
    void vklApi.fetchBookingDetailFromBackend(detailBookingId).then(() => {
      setDetailTick(t => t + 1);
    });
  }, [detailBookingId]);

  const allServices = vklApi.getServices().filter(s => s.vkl_trang_thai === 'active');
  const selectedBooking: VklLichDatSan | undefined = detailBookingId
    ? bookings.find(b => b.vkl_ma_lich_dat === detailBookingId)
    : undefined;

  const filteredBookings = bookings.filter(b => {
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const matchCode = b.vkl_ma_dat_san.toLowerCase().includes(term);
      const matchName = b.vkl_ten_nguoi_dat.toLowerCase().includes(term);
      const matchPhone = b.vkl_sdt_nguoi_dat.includes(term);
      if (!matchCode && !matchName && !matchPhone) return false;
    }
    if (statusFilter !== 'all' && b.vkl_trang_thai !== statusFilter) return false;
    if (paymentFilter !== 'all' && b.vkl_trang_thai_thanh_toan !== paymentFilter) return false;
    return true;
  });

  const handleAddService = (bookingId: number) => {
    if (!addServiceId || addServiceQty <= 0) return;
    if (vklApi.addBookingService(bookingId, addServiceId, addServiceQty)) {
      refreshData();
      setAddServiceQty(1);
    }
  };

  const handleRemoveService = (bookingId: number, detailId: number) => {
    if (vklApi.removeBookingService(bookingId, detailId)) {
      refreshData();
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      {/* Tiêu đề trang */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Quản Lý Lịch Đặt Sân ({bookings.length})
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          Duyệt lịch, kiểm soát giờ chơi, quản lý dịch vụ đính kèm và đối soát thanh toán tại sân
        </p>
      </div>

      {/* Thanh tìm kiếm & bộ lọc */}
      <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo mã đặt, tên người đặt hoặc SĐT..."
            className="w-full text-xs pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-emerald-600 focus:bg-white"
          />
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | BookingStatus)}
            className="w-full text-xs px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-emerald-600 focus:bg-white"
          >
            <option value="all">Tất cả trạng thái lịch đặt</option>
            <option value="pending">Chờ xác nhận</option>
            <option value="confirmed">Đã xác nhận</option>
            <option value="completed">Đã hoàn thành</option>
            <option value="cancelled">Đã hủy</option>
          </select>
        </div>

        <div>
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value as 'all' | PaymentStatus)}
            className="w-full text-xs px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-emerald-600 focus:bg-white"
          >
            <option value="all">Tất cả trạng thái thanh toán</option>
            <option value="paid">Đã thanh toán (Paid)</option>
            <option value="unpaid">Chưa thanh toán (Unpaid)</option>
            <option value="refunded">Đã hoàn tiền (Refunded)</option>
          </select>
        </div>
      </div>

      {/* Bảng danh sách lịch đặt */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/80 border-b border-gray-100 text-gray-500 uppercase tracking-wider text-[11px] font-bold">
              <tr>
                <th className="py-4 px-5">Mã vé & Ngày đặt</th>
                <th className="py-4 px-5">Khách hàng</th>
                <th className="py-4 px-5">Sân & Giờ chơi</th>
                <th className="py-4 px-5">Tổng thanh toán</th>
                <th className="py-4 px-5">Trạng thái đơn</th>
                <th className="py-4 px-5">Thanh toán</th>
                <th className="py-4 px-5 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredBookings.map((b) => {
                const court = courts.find(c => c.vkl_ma_san === b.vkl_ma_san);
                const statusCfg = vklGetBookingStatusConfig(b.vkl_trang_thai);
                const payCfg = vklGetPaymentStatusConfig(b.vkl_trang_thai_thanh_toan);
                const methodCfg = vklGetPaymentMethodConfig(b.vkl_phuong_thuc_thanh_toan);
                const finalPayable = vklGetBookingPayable(b);

                return (
                  <tr key={b.vkl_ma_lich_dat} className="hover:bg-gray-50/60 transition-colors">
                    <td className="py-4 px-5">
                      <strong className="font-mono text-slate-900 block">{b.vkl_ma_dat_san}</strong>
                      <span className="text-[11px] text-gray-400">{vklFormatDate(b.vkl_ngay_dat)}</span>
                    </td>

                    <td className="py-4 px-5">
                      <span className="font-bold text-gray-900 block">{b.vkl_ten_nguoi_dat}</span>
                      <span className="text-[11px] text-emerald-700 font-semibold">{b.vkl_sdt_nguoi_dat}</span>
                    </td>

                    <td className="py-4 px-5">
                      <span className="font-bold text-gray-900 block">{court?.vkl_ten_san}</span>
                      <span className="text-[11px] text-gray-500 font-medium block">
                        {b.vkl_gio_bat_dau} - {b.vkl_gio_ket_thuc} ({b.vkl_tong_gio}h)
                      </span>
                      {b.vkl_qua_tang && (
                        <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-cyan-800 bg-cyan-50 px-2 py-0.5 rounded-md border border-cyan-200">
                          🎁 {b.vkl_qua_tang}
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-5">
                      <span className="font-bold text-emerald-700 text-sm block">
                        {vklFormatCurrency(finalPayable)}
                      </span>
                      {b.vkl_tien_dich_vu > 0 && (
                        <span className="text-[10px] text-sky-700 block">
                          +{vklFormatCurrency(b.vkl_tien_dich_vu)} dịch vụ
                        </span>
                      )}
                      {b.vkl_tien_giam > 0 && (
                        <span className="text-[10px] text-rose-600 block">
                          -{vklFormatCurrency(b.vkl_tien_giam)} {b.vkl_ma_khuyen_mai_code ? `(${b.vkl_ma_khuyen_mai_code})` : ''}
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-5">
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${statusCfg.color}`}>
                        {statusCfg.label}
                      </span>
                    </td>

                    <td className="py-4 px-5 space-y-1">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border block w-fit ${payCfg.color}`}>
                        {payCfg.label}
                      </span>
                      <span className="text-[10px] text-gray-500 block">
                        {methodCfg.shortLabel}
                      </span>
                    </td>

                    <td className="py-4 px-5 text-right space-x-1 whitespace-nowrap">
                      <button
                        onClick={() => setDetailBookingId(b.vkl_ma_lich_dat)}
                        className="px-2.5 py-1 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100 font-bold text-[11px] cursor-pointer inline-flex items-center gap-1"
                        title="Chi tiết giá, dịch vụ & lịch sử"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Chi tiết</span>
                      </button>

                      {b.vkl_trang_thai === 'pending' && (
                        <button
                          onClick={() => updateBookingStatus(b.vkl_ma_lich_dat, 'confirmed', 'admin', 'Admin duyệt lịch đặt')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                        >
                          Duyệt
                        </button>
                      )}

                      {b.vkl_trang_thai === 'confirmed' && (
                        <button
                          onClick={() => updateBookingStatus(b.vkl_ma_lich_dat, 'completed', 'admin', 'Hoàn thành trận đấu')}
                          className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] cursor-pointer"
                        >
                          Xong
                        </button>
                      )}

                      {b.vkl_trang_thai_thanh_toan === 'unpaid' && b.vkl_trang_thai !== 'cancelled' && (
                        <button
                          onClick={() => updatePaymentStatus(b.vkl_ma_lich_dat, 'paid')}
                          className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-[11px] cursor-pointer"
                          title="Thu tiền tại quầy hoặc xác nhận online"
                        >
                          Đã thu tiền
                        </button>
                      )}

                      {b.vkl_trang_thai !== 'cancelled' && b.vkl_trang_thai !== 'completed' && (
                        <button
                          onClick={() => updateBookingStatus(b.vkl_ma_lich_dat, 'cancelled', 'admin', 'Admin hủy lịch đặt')}
                          className="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold text-[11px] cursor-pointer"
                        >
                          Hủy
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal chi tiết đơn đặt: Giá theo khung giờ, Dịch vụ kèm theo & Lịch sử trạng thái */}
      {selectedBooking && (
        <VklModal
          isOpen={true}
          onClose={() => setDetailBookingId(null)}
          title={`CHI TIẾT ĐƠN ĐẶT #${selectedBooking.vkl_ma_dat_san}`}
          subtitle={`${selectedBooking.vkl_ten_nguoi_dat} • ${selectedBooking.vkl_sdt_nguoi_dat} • Ngày ${vklFormatDate(selectedBooking.vkl_ngay_dat)}`}
          maxWidth="lg"
        >
          {(() => {
            const breakdowns = vklApi.getBookingPriceBreakdown(selectedBooking.vkl_ma_lich_dat);
            const attachedServices = vklApi.getBookingServices(selectedBooking.vkl_ma_lich_dat);
            const history = vklApi.getBookingHistory(selectedBooking.vkl_ma_lich_dat);

            return (
              <div className="space-y-5 text-xs">
                {/* Tổng hợp tiền */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  <div>
                    <span className="text-gray-400 block">Tiền thuê sân</span>
                    <strong className="text-slate-900">{vklFormatCurrency(selectedBooking.vkl_tong_tien)}</strong>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Tiền dịch vụ</span>
                    <strong className="text-sky-700">+{vklFormatCurrency(selectedBooking.vkl_tien_dich_vu)}</strong>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Giảm giá</span>
                    <strong className="text-rose-600">-{vklFormatCurrency(selectedBooking.vkl_tien_giam)}</strong>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Tổng thanh toán</span>
                    <strong className="text-emerald-700 text-sm font-black">
                      {vklFormatCurrency(vklGetBookingPayable(selectedBooking))}
                    </strong>
                  </div>
                </div>

                {/* Chi tiết giá theo khung giờ */}
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-emerald-600" />
                    Chi tiết giá theo khung giờ
                  </h4>
                  {breakdowns.length > 0 ? (
                    <div className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100">
                      {breakdowns.map((br, idx) => (
                        <div key={br.vkl_ma_chi_tiet_gia || idx} className="p-3 flex items-center justify-between">
                          <div>
                            <span className="font-bold text-slate-800">{vklFormatPeriodLabel(br.vkl_buoi)}</span>
                            <span className="text-[11px] text-gray-500 block">
                              {br.vkl_gio_bat_dau.slice(0, 5)} - {br.vkl_gio_ket_thuc.slice(0, 5)} ({br.vkl_so_gio}h × {vklFormatCurrency(br.vkl_don_gia)})
                            </span>
                          </div>
                          <strong className="text-emerald-700">{vklFormatCurrency(br.vkl_thanh_tien)}</strong>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-400 italic">Không có dòng chi tiết giá riêng</p>
                  )}
                </div>

                {/* Quản lý dịch vụ đi kèm */}
                <div className="space-y-2.5">
                  <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-sky-600" />
                    Dịch vụ đi kèm
                  </h4>
                  {attachedServices.length > 0 ? (
                    <div className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100">
                      {attachedServices.map((sv, idx) => (
                        <div key={sv.vkl_ma_chi_tiet_dich_vu || idx} className="p-3 flex items-center justify-between gap-2">
                          <div>
                            <span className="font-bold text-slate-800">{sv.vkl_ten_dich_vu || `Dịch vụ #${sv.vkl_ma_dich_vu}`}</span>
                            <span className="text-[11px] text-gray-500 block">
                              {sv.vkl_so_luong} {vklFormatServiceUnit(sv.vkl_don_vi || 'lan')} × {vklFormatCurrency(sv.vkl_don_gia)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <strong className="text-sky-700">{vklFormatCurrency(sv.vkl_thanh_tien)}</strong>
                            {sv.vkl_ma_chi_tiet_dich_vu && (
                              <button
                                type="button"
                                onClick={() => handleRemoveService(selectedBooking.vkl_ma_lich_dat, sv.vkl_ma_chi_tiet_dich_vu!)}
                                className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                                title="Xóa dịch vụ"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-400 italic">Chưa có dịch vụ nào đính kèm đơn này</p>
                  )}

                  {/* Thêm nhanh dịch vụ phát sinh tại sân */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <select
                      value={addServiceId}
                      onChange={(e) => setAddServiceId(Number(e.target.value))}
                      className="flex-1 min-w-[180px] p-2 rounded-xl border border-gray-200 bg-white font-semibold"
                    >
                      {allServices.map(s => (
                        <option key={s.vkl_ma_dich_vu} value={s.vkl_ma_dich_vu}>
                          {s.vkl_ten_dich_vu} ({vklFormatCurrency(s.vkl_don_gia)}/{vklFormatServiceUnit(s.vkl_don_vi)})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={addServiceQty}
                      onChange={(e) => setAddServiceQty(Math.max(1, Number(e.target.value)))}
                      className="w-16 p-2 rounded-xl border border-gray-200 text-center font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddService(selectedBooking.vkl_ma_lich_dat)}
                      className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm dịch vụ</span>
                    </button>
                  </div>
                </div>

                {/* Lịch sử thay đổi trạng thái */}
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-amber-600" />
                    Lịch sử trạng thái
                  </h4>
                  <div className="bg-gray-50 rounded-2xl border border-gray-200 p-3 space-y-1.5 max-h-40 overflow-y-auto">
                    {history.length > 0 ? history.map(h => (
                      <div key={h.vkl_ma_lich_su} className="flex items-center justify-between gap-2 text-[11px]">
                        <span>
                          <strong>{h.vkl_trang_thai_cu ? `${h.vkl_trang_thai_cu} → ` : ''}{h.vkl_trang_thai_moi}</strong>
                          {h.vkl_ghi_chu ? ` — ${h.vkl_ghi_chu}` : ''}
                        </span>
                        <span className="text-gray-400 shrink-0">
                          {h.vkl_nguoi_thuc_hien} • {new Date(h.vkl_thoi_gian).toLocaleString('vi-VN')}
                        </span>
                      </div>
                    )) : (
                      <span className="text-gray-400 italic">Chưa có lịch sử cập nhật</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </VklModal>
      )}
    </div>
  );
};

