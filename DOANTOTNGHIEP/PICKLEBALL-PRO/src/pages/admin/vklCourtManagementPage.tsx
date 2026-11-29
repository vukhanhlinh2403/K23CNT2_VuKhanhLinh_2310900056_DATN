import React, { useState } from 'react';
import { Plus, Wrench, DollarSign, Save } from 'lucide-react';
import { useVklBooking } from '../../contexts/vklBookingContext';
import { VklSan, CourtStatus, MaintenanceStatus } from '../../types/vkltypes';
import {
  vklFormatCurrency,
  vklGetCourtStatusConfig,
  vklFormatPeriodLabel,
  vklGetMaintenanceStatusConfig
} from '../../utils/vklhelpers';
import { VklButton } from '../../components/common/vklButton';
import { VklModal } from '../../components/common/vklModal';
import { VklInput } from '../../components/common/vklInput';

export const VklCourtManagementPage: React.FC = () => {
  const {
    courts,
    pricing,
    maintenance,
    saveCourt,
    deleteCourt,
    updatePricing,
    createMaintenance,
    updateMaintenance
  } = useVklBooking();

  const [editingCourt, setEditingCourt] = useState<Partial<VklSan> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Giá nháp cho bảng giá khung giờ
  const [priceDrafts, setPriceDrafts] = useState<Record<number, number>>({});
  const [pricingMsg, setPricingMsg] = useState('');

  // Trạng thái modal bảo trì sân
  const [isMaintModalOpen, setIsMaintModalOpen] = useState(false);
  const [maintCourtId, setMaintCourtId] = useState<number>(courts[0]?.vkl_ma_san || 1);
  const [maintTitle, setMaintTitle] = useState('');
  const [maintContent, setMaintContent] = useState('');
  const [maintDate, setMaintDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [maintStartTime, setMaintStartTime] = useState('08:00');
  const [maintEndTime, setMaintEndTime] = useState('12:00');
  const [maintError, setMaintError] = useState('');

  const handleOpenAdd = () => {
    const nextNum = courts.length > 0 ? Math.max(...courts.map(c => c.vkl_so_san)) + 1 : 1;
    setEditingCourt({
      vkl_so_san: nextNum,
      vkl_ten_san: `PicklePro Sân ${nextNum}`,
      vkl_dia_chi: '123 Đường Láng, Đống Đa, Hà Nội',
      vkl_mo_ta: 'Sân thi đấu tiêu chuẩn USAPA',
      vkl_loai_san: 'indoor',
      vkl_trang_thai: 'available',
      vkl_hinh_anh: '/images/courts/pickleball_indoor_court.jpg'
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (court: VklSan) => {
    setEditingCourt({ ...court });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourt) return;
    await saveCourt(editingCourt);
    setIsModalOpen(false);
    setEditingCourt(null);
  };

  const handleToggleStatus = async (court: VklSan) => {
    const nextStatus: CourtStatus = court.vkl_trang_thai === 'available' ? 'maintenance' : 'available';
    await saveCourt({ ...court, vkl_trang_thai: nextStatus });
  };

  const handleSavePricingRow = async (id: number, currentPrice: number) => {
    const newPrice = priceDrafts[id] ?? currentPrice;
    const res = await updatePricing(id, newPrice);
    if (res.success) {
      setPricingMsg(`Đã cập nhật bảng giá #${id} thành ${vklFormatCurrency(newPrice)}`);
      setTimeout(() => setPricingMsg(''), 3000);
    }
  };

  const handleCreateMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    setMaintError('');
    const res = await createMaintenance({
      vkl_ma_san: maintCourtId,
      vkl_tieu_de: maintTitle,
      vkl_noi_dung: maintContent,
      vkl_thoi_gian_bat_dau: `${maintDate} ${maintStartTime}:00`,
      vkl_thoi_gian_ket_thuc: `${maintDate} ${maintEndTime}:00`,
      vkl_trang_thai: 'scheduled'
    });
    if (res.success) {
      setIsMaintModalOpen(false);
      setMaintTitle('');
      setMaintContent('');
    } else {
      setMaintError(res.message);
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-8">
      {/* Tiêu đề & nút thao tác nhanh */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Quản Lý Sân, Bảng Giá & Bảo Trì
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Tổng cộng {courts.length} sân • Giá thuê áp dụng tự động theo bảng giá khung giờ
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <VklButton
            variant="outline"
            onClick={() => {
              setMaintError('');
              setIsMaintModalOpen(true);
            }}
            icon={<Wrench className="w-4 h-4" />}
          >
            Lên lịch bảo trì
          </VklButton>
          <VklButton
            variant="primary"
            onClick={handleOpenAdd}
            icon={<Plus className="w-4 h-4" />}
          >
            Thêm sân mới
          </VklButton>
        </div>
      </div>

      {/* 1. Bảng danh sách sân (vkl_san) */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/80 border-b border-gray-100 text-gray-500 uppercase tracking-wider text-[11px] font-bold">
              <tr>
                <th className="py-4 px-5">Số sân & Tên sân</th>
                <th className="py-4 px-5">Địa chỉ</th>
                <th className="py-4 px-5">Loại sân</th>
                <th className="py-4 px-5">Trạng thái</th>
                <th className="py-4 px-5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {courts.map((court) => {
                const statusCfg = vklGetCourtStatusConfig(court.vkl_trang_thai);

                return (
                  <tr key={court.vkl_ma_san} className="hover:bg-gray-50/60 transition-colors">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <img
                          src={court.vkl_hinh_anh || '/images/courts/pickleball_indoor_court.jpg'}
                          alt={court.vkl_ten_san}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-xl object-cover shrink-0 border border-gray-200"
                        />
                        <div>
                          <strong className="text-sm font-bold text-gray-900 block">
                            {court.vkl_ten_san}
                          </strong>
                          <span className="text-[11px] text-gray-400">
                            Số hiệu: #{court.vkl_so_san}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-5 text-gray-600 max-w-xs truncate">
                      {court.vkl_dia_chi}
                    </td>

                    <td className="py-4 px-5 font-semibold text-gray-700">
                      {court.vkl_loai_san === 'indoor' ? '🏢 Trong nhà' : '☀️ Ngoài trời'}
                    </td>

                    <td className="py-4 px-5">
                      <button
                        onClick={() => handleToggleStatus(court)}
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full border cursor-pointer ${statusCfg.color}`}
                        title="Bấm để đổi trạng thái Sẵn sàng / Bảo trì"
                      >
                        {statusCfg.label}
                      </button>
                    </td>

                    <td className="py-4 px-5 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => handleOpenEdit(court)}
                        className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 text-gray-700 font-bold transition-colors cursor-pointer text-xs"
                      >
                        Sửa
                      </button>
                      <button
                        onClick={() => deleteCourt(court.vkl_ma_san)}
                        className="px-3 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 font-bold transition-colors cursor-pointer text-xs"
                      >
                        Ngừng
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Bảng giá theo khung giờ (vkl_bang_gia) */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-600" />
            <div>
              <h2 className="text-base font-black text-slate-900">Bảng Giá Chung Theo Khung Giờ</h2>
              <p className="text-xs text-gray-500">Áp dụng tự động cho toàn bộ sân theo ngày thường / cuối tuần và buổi sáng / chiều / tối</p>
            </div>
          </div>
          {pricingMsg && (
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-200">
              {pricingMsg}
            </span>
          )}
        </div>

        <div className="overflow-x-auto text-xs">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-gray-500 uppercase font-bold text-[11px]">
              <tr>
                <th className="py-3 px-4">Loại ngày</th>
                <th className="py-3 px-4">Khung buổi</th>
                <th className="py-3 px-4">Giờ áp dụng</th>
                <th className="py-3 px-4">Đơn giá / giờ (VNĐ)</th>
                <th className="py-3 px-4 text-right">Cập nhật</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {pricing.map((row) => {
                const draftVal = priceDrafts[row.vkl_ma_bang_gia] ?? row.vkl_gia_moi_gio;
                return (
                  <tr key={row.vkl_ma_bang_gia} className="hover:bg-gray-50/50">
                    <td className="py-3 px-4 font-bold">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] border ${
                        row.vkl_loai_ngay === 'weekday'
                          ? 'bg-slate-100 text-slate-800 border-slate-200'
                          : 'bg-amber-50 text-amber-900 border-amber-200'
                      }`}>
                        {row.vkl_loai_ngay === 'weekday' ? 'Ngày thường (T2 - T6)' : 'Cuối tuần (T7 - CN)'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-gray-700">
                      {vklFormatPeriodLabel(row.vkl_buoi)}
                    </td>
                    <td className="py-3 px-4 font-mono text-gray-600">
                      {row.vkl_gio_bat_dau.slice(0, 5)} - {row.vkl_gio_ket_thuc.slice(0, 5)}
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        step={5000}
                        min={0}
                        value={draftVal}
                        onChange={(e) =>
                          setPriceDrafts(prev => ({
                            ...prev,
                            [row.vkl_ma_bang_gia]: Number(e.target.value)
                          }))
                        }
                        className="w-36 px-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 font-bold text-emerald-800 focus:bg-white focus:border-emerald-600 outline-none"
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleSavePricingRow(row.vkl_ma_bang_gia, row.vkl_gia_moi_gio)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Lưu giá</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Lịch bảo trì sân (vkl_bao_tri_san) */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wrench className="w-5 h-5 text-amber-600" />
            <div>
              <h2 className="text-base font-black text-slate-900">Lịch Bảo Trì Sân</h2>
              <p className="text-xs text-gray-500">Các khung giờ bảo trì sẽ tự động chặn đặt sân trên lưới thời gian</p>
            </div>
          </div>
          <span className="text-xs font-bold text-gray-500">{maintenance.length} Lịch bảo trì</span>
        </div>

        <div className="overflow-x-auto text-xs">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-gray-500 uppercase font-bold text-[11px]">
              <tr>
                <th className="py-3 px-4">Sân</th>
                <th className="py-3 px-4">Tiêu đề & Nội dung</th>
                <th className="py-3 px-4">Thời gian bảo trì</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4 text-right">Cập nhật</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {maintenance.map((m) => {
                const cfg = vklGetMaintenanceStatusConfig(m.vkl_trang_thai);
                return (
                  <tr key={m.vkl_ma_bao_tri} className="hover:bg-gray-50/50">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {m.vkl_ten_san || `Sân #${m.vkl_ma_san}`}
                    </td>
                    <td className="py-3 px-4">
                      <strong className="text-gray-900 block">{m.vkl_tieu_de}</strong>
                      {m.vkl_noi_dung && <span className="text-[11px] text-gray-500">{m.vkl_noi_dung}</span>}
                    </td>
                    <td className="py-3 px-4 font-mono text-gray-600">
                      {m.vkl_thoi_gian_bat_dau.slice(0, 16).replace('T', ' ')} → {m.vkl_thoi_gian_ket_thuc.slice(0, 16).replace('T', ' ')}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${cfg.color}`}>
                        {cfg.label}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <select
                        value={m.vkl_trang_thai}
                        onChange={(e) => updateMaintenance(m.vkl_ma_bao_tri, { vkl_trang_thai: e.target.value as MaintenanceStatus })}
                        className="text-[11px] font-bold px-2.5 py-1 rounded-lg border border-gray-200 bg-white cursor-pointer"
                      >
                        <option value="scheduled">Đã lên lịch</option>
                        <option value="in_progress">Đang bảo trì</option>
                        <option value="completed">Đã hoàn tất</option>
                        <option value="cancelled">Đã hủy</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
              {maintenance.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-gray-400">
                    Chưa có lịch bảo trì sân nào
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal thêm / cập nhật thông tin sân */}
      {isModalOpen && editingCourt && (
        <VklModal
          isOpen={true}
          onClose={() => setIsModalOpen(false)}
          title={editingCourt.vkl_ma_san ? 'CẬP NHẬT THÔNG TIN SÂN' : 'THÊM SÂN MỚI'}
          maxWidth="lg"
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <VklInput
                label="Số thứ tự sân *"
                type="number"
                value={editingCourt.vkl_so_san || ''}
                onChange={(e) => setEditingCourt({ ...editingCourt, vkl_so_san: Number(e.target.value) })}
                required
              />
              <VklInput
                label="Tên sân *"
                value={editingCourt.vkl_ten_san || ''}
                onChange={(e) => setEditingCourt({ ...editingCourt, vkl_ten_san: e.target.value })}
                required
              />
            </div>

            <VklInput
              label="Địa chỉ sân *"
              value={editingCourt.vkl_dia_chi || ''}
              onChange={(e) => setEditingCourt({ ...editingCourt, vkl_dia_chi: e.target.value })}
              required
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">Loại sân</label>
                <select
                  value={editingCourt.vkl_loai_san || 'indoor'}
                  onChange={(e) => setEditingCourt({ ...editingCourt, vkl_loai_san: e.target.value as 'indoor' | 'outdoor' })}
                  className="w-full text-xs px-3 py-2.5 bg-white border border-gray-200 rounded-xl outline-none"
                >
                  <option value="indoor">Trong nhà (Indoor)</option>
                  <option value="outdoor">Ngoài trời (Outdoor)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">Trạng thái sân</label>
                <select
                  value={editingCourt.vkl_trang_thai || 'available'}
                  onChange={(e) => setEditingCourt({ ...editingCourt, vkl_trang_thai: e.target.value as CourtStatus })}
                  className="w-full text-xs px-3 py-2.5 bg-white border border-gray-200 rounded-xl outline-none"
                >
                  <option value="available">Sẵn sàng đón khách</option>
                  <option value="maintenance">Bảo trì bảo dưỡng</option>
                  <option value="inactive">Tạm ngưng hoạt động</option>
                </select>
              </div>
            </div>

            <VklInput
              label="Mô tả đặc điểm sân"
              value={editingCourt.vkl_mo_ta || ''}
              onChange={(e) => setEditingCourt({ ...editingCourt, vkl_mo_ta: e.target.value })}
            />

            <VklInput
              label="Đường dẫn ảnh đại diện"
              value={editingCourt.vkl_hinh_anh || ''}
              onChange={(e) => setEditingCourt({ ...editingCourt, vkl_hinh_anh: e.target.value })}
            />

            <div className="flex justify-end gap-2 pt-3">
              <VklButton variant="outline" type="button" onClick={() => setIsModalOpen(false)}>
                Hủy
              </VklButton>
              <VklButton variant="primary" type="submit">
                Lưu sân
              </VklButton>
            </div>
          </form>
        </VklModal>
      )}

      {/* Modal tạo lịch bảo trì sân */}
      {isMaintModalOpen && (
        <VklModal
          isOpen={true}
          onClose={() => setIsMaintModalOpen(false)}
          title="LÊN LỊCH BẢO TRÌ SÂN"
          subtitle="Khung giờ bảo trì sẽ không cho phép khách đặt trùng lịch"
          maxWidth="md"
        >
          <form onSubmit={handleCreateMaintenance} className="space-y-4 text-xs">
            {maintError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold">
                {maintError}
              </div>
            )}
            <div>
              <label className="block font-bold text-gray-700 mb-1">Chọn sân bảo trì *</label>
              <select
                value={maintCourtId}
                onChange={(e) => setMaintCourtId(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-gray-200 bg-white font-semibold"
              >
                {courts.map(c => (
                  <option key={c.vkl_ma_san} value={c.vkl_ma_san}>
                    {c.vkl_ten_san} (Sân #{c.vkl_so_san})
                  </option>
                ))}
              </select>
            </div>
            <VklInput
              label="Tiêu đề bảo trì *"
              placeholder="VD: Bảo dưỡng mặt sân & kiểm tra đèn LED"
              value={maintTitle}
              onChange={(e) => setMaintTitle(e.target.value)}
              required
            />
            <div className="grid grid-cols-3 gap-2">
              <VklInput
                label="Ngày *"
                type="date"
                value={maintDate}
                onChange={(e) => setMaintDate(e.target.value)}
                required
              />
              <VklInput
                label="Từ giờ *"
                type="time"
                value={maintStartTime}
                onChange={(e) => setMaintStartTime(e.target.value)}
                required
              />
              <VklInput
                label="Đến giờ *"
                type="time"
                value={maintEndTime}
                onChange={(e) => setMaintEndTime(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Nội dung chi tiết</label>
              <textarea
                rows={2}
                value={maintContent}
                onChange={(e) => setMaintContent(e.target.value)}
                placeholder="Mô tả hạng mục bảo trì..."
                className="w-full p-2.5 rounded-xl border border-gray-200 outline-none focus:border-emerald-600"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <VklButton variant="outline" type="button" onClick={() => setIsMaintModalOpen(false)}>
                Hủy
              </VklButton>
              <VklButton variant="amber" type="submit">
                Lưu lịch bảo trì
              </VklButton>
            </div>
          </form>
        </VklModal>
      )}
    </div>
  );
};

