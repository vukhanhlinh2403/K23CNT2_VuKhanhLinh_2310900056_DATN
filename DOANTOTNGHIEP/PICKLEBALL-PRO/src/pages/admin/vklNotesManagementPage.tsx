import React, { useState } from 'react';
import {
  FileText,
  Search,
  Plus,
  Clock,
  Phone,
  History,
  Wrench
} from 'lucide-react';
import { useVklBooking } from '../../contexts/vklBookingContext';
import { vklApi } from '../../services/vklapi';
import { VklModal } from '../../components/common/vklModal';
import {
  vklFormatDate,
  vklGetBookingStatusConfig,
  vklGetMaintenanceStatusConfig,
  vklGetStorage,
  vklSetStorage
} from '../../utils/vklhelpers';
import { MaintenanceStatus, VklLichDatSan } from '../../types/vkltypes';

export const VklNotesManagementPage: React.FC = () => {
  const { bookings, courts, maintenance, createMaintenance, updateMaintenance, refreshData } = useVklBooking();
  const [activeTab, setActiveTab] = useState<'notes' | 'history' | 'maintenance'>('notes');
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddNoteOpen, setIsAddNoteOpen] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState<number>(bookings[0]?.vkl_ma_lich_dat || 1);
  const [noteInput, setNoteInput] = useState('');

  const [isMaintOpen, setIsMaintOpen] = useState(false);
  const [maintCourtId, setMaintCourtId] = useState<number>(courts[0]?.vkl_ma_san || 1);
  const [maintTitle, setMaintTitle] = useState('');
  const [maintContent, setMaintContent] = useState('');
  const [maintDate, setMaintDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [maintStart, setMaintStart] = useState('08:00');
  const [maintEnd, setMaintEnd] = useState('12:00');
  const [maintError, setMaintError] = useState('');

  const allHistory = vklApi.getAllBookingHistory();
  const bookingsWithNotes = bookings.filter(b => Boolean(b.vkl_ghi_chu && b.vkl_ghi_chu.trim()));

  const filteredNotes = bookingsWithNotes.filter(b => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      (b.vkl_ghi_chu || '').toLowerCase().includes(q) ||
      b.vkl_ma_dat_san.toLowerCase().includes(q) ||
      b.vkl_ten_nguoi_dat.toLowerCase().includes(q)
    );
  });

  const filteredHistory = allHistory.filter(h => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    const b = bookings.find(item => item.vkl_ma_lich_dat === h.vkl_ma_lich_dat);
    return (
      (h.vkl_ghi_chu || '').toLowerCase().includes(q) ||
      h.vkl_nguoi_thuc_hien.toLowerCase().includes(q) ||
      (b?.vkl_ma_dat_san || '').toLowerCase().includes(q)
    );
  });

  const filteredMaint = maintenance.filter(m => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      m.vkl_tieu_de.toLowerCase().includes(q) ||
      (m.vkl_noi_dung || '').toLowerCase().includes(q) ||
      (m.vkl_ten_san || '').toLowerCase().includes(q)
    );
  });

  const handleSaveBookingNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    const allBookings = vklGetStorage<VklLichDatSan[]>('bookings', []);
    const idx = allBookings.findIndex(b => b.vkl_ma_lich_dat === selectedBookingId);
    if (idx !== -1) {
      allBookings[idx] = {
        ...allBookings[idx],
        vkl_ghi_chu: noteInput.trim(),
        vkl_ngay_cap_nhat: new Date().toISOString()
      };
      vklSetStorage('bookings', allBookings);
      refreshData();
    }
    setIsAddNoteOpen(false);
    setNoteInput('');
  };

  const handleCreateMaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setMaintError('');
    const res = await createMaintenance({
      vkl_ma_san: maintCourtId,
      vkl_tieu_de: maintTitle,
      vkl_noi_dung: maintContent,
      vkl_thoi_gian_bat_dau: `${maintDate} ${maintStart}:00`,
      vkl_thoi_gian_ket_thuc: `${maintDate} ${maintEnd}:00`,
      vkl_trang_thai: 'scheduled'
    });
    if (res.success) {
      setIsMaintOpen(false);
      setMaintTitle('');
      setMaintContent('');
    } else {
      setMaintError(res.message);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <FileText className="w-6 h-6 text-[#16a34a]" />
            <span>Ghi Chú Đặt Sân, Lịch Sử & Bảo Trì</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Đồng bộ ghi chú trên đơn đặt, nhật ký đổi trạng thái & bảo trì sân
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setMaintError('');
              setIsMaintOpen(true);
            }}
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Wrench className="w-4 h-4" />
            <span>Thêm lịch bảo trì</span>
          </button>
          <button
            onClick={() => setIsAddNoteOpen(true)}
            className="bg-[#15803d] hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Cập nhật ghi chú đơn</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-5 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab('notes')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'notes' ? 'bg-slate-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Ghi chú đơn đặt ({bookingsWithNotes.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'history' ? 'bg-slate-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Lịch sử thay đổi ({allHistory.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('maintenance')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'maintenance' ? 'bg-slate-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Bảo trì sân ({maintenance.length})</span>
            </button>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo mã đặt, ghi chú, người thực hiện..."
              className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-emerald-600 focus:bg-white transition-all"
            />
          </div>
        </div>

        {activeTab === 'notes' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredNotes.map((b) => {
              const court = courts.find(c => c.vkl_ma_san === b.vkl_ma_san);
              return (
                <div
                  key={b.vkl_ma_lich_dat}
                  className="p-4 rounded-2xl border border-gray-100 bg-gray-50/50 hover:bg-white hover:border-emerald-200 transition-all space-y-2.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#16a34a] bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100 font-mono">
                      #{b.vkl_ma_dat_san} • {court?.vkl_ten_san || `Sân ${b.vkl_ma_san}`}
                    </span>
                    <span className="text-[10px] text-gray-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {vklFormatDate(b.vkl_ngay_dat)} ({b.vkl_gio_bat_dau})
                    </span>
                  </div>

                  <p className="text-xs text-gray-800 font-medium leading-relaxed bg-white p-3 rounded-xl border border-gray-100">
                    "{b.vkl_ghi_chu}"
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1">
                    <span className="flex items-center gap-1">
                      <Phone className="w-3 h-3 text-emerald-600" />
                      <strong>{b.vkl_sdt_nguoi_dat}</strong>
                    </span>
                    <span>Khách: <strong>{b.vkl_ten_nguoi_dat}</strong></span>
                  </div>
                </div>
              );
            })}
            {filteredNotes.length === 0 && (
              <div className="col-span-2 py-10 text-center text-gray-400 text-xs">
                Không có đơn đặt nào có ghi chú phù hợp
              </div>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-500 uppercase font-bold text-[11px]">
                <tr>
                  <th className="py-3 px-4">Mã đặt sân</th>
                  <th className="py-3 px-4">Chuyển trạng thái</th>
                  <th className="py-3 px-4">Người thực hiện</th>
                  <th className="py-3 px-4">Ghi chú</th>
                  <th className="py-3 px-4">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredHistory.map(h => {
                  const b = bookings.find(item => item.vkl_ma_lich_dat === h.vkl_ma_lich_dat);
                  const newCfg = vklGetBookingStatusConfig(h.vkl_trang_thai_moi);
                  return (
                    <tr key={h.vkl_ma_lich_su} className="hover:bg-gray-50/50">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        #{b?.vkl_ma_dat_san || h.vkl_ma_lich_dat}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-gray-400 mr-1.5">
                          {h.vkl_trang_thai_cu ? `${h.vkl_trang_thai_cu} →` : 'Tạo mới →'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${newCfg.color}`}>
                          {newCfg.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-gray-700">{h.vkl_nguoi_thuc_hien}</td>
                      <td className="py-3 px-4 text-gray-600">{h.vkl_ghi_chu || '—'}</td>
                      <td className="py-3 px-4 text-gray-400">{new Date(h.vkl_thoi_gian).toLocaleString('vi-VN')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'maintenance' && (
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-500 uppercase font-bold text-[11px]">
                <tr>
                  <th className="py-3 px-4">Sân</th>
                  <th className="py-3 px-4">Tiêu đề & Nội dung</th>
                  <th className="py-3 px-4">Khung giờ bảo trì</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Cập nhật</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredMaint.map(m => {
                  const cfg = vklGetMaintenanceStatusConfig(m.vkl_trang_thai);
                  return (
                    <tr key={m.vkl_ma_bao_tri} className="hover:bg-gray-50/50">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {m.vkl_ten_san || `Sân #${m.vkl_ma_san}`}
                      </td>
                      <td className="py-3 px-4">
                        <strong className="text-gray-900 block">{m.vkl_tieu_de}</strong>
                        <span className="text-[11px] text-gray-500">{m.vkl_noi_dung || '—'}</span>
                      </td>
                      <td className="py-3 px-4 font-mono text-gray-600">
                        {m.vkl_thoi_gian_bat_dau.slice(0, 16).replace('T', ' ')} → {m.vkl_thoi_gian_ket_thuc.slice(0, 16).replace('T', ' ')}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${cfg.color}`}>
                          {cfg.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <select
                          value={m.vkl_trang_thai}
                          onChange={(e) => updateMaintenance(m.vkl_ma_bao_tri, { vkl_trang_thai: e.target.value as MaintenanceStatus })}
                          className="text-[11px] font-bold px-2 py-1 rounded-lg border border-gray-200 bg-white cursor-pointer"
                        >
                          <option value="scheduled">Đã lên lịch</option>
                          <option value="in_progress">Đang bảo trì</option>
                          <option value="completed">Hoàn tất</option>
                          <option value="cancelled">Đã hủy</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isAddNoteOpen && (
        <VklModal
          isOpen={true}
          onClose={() => setIsAddNoteOpen(false)}
          title="Cập Nhật Ghi Chú Lịch Đặt Sân"
          subtitle="Lưu ghi chú vào trường vkl_ghi_chu của bảng vkl_lich_dat_san"
          maxWidth="md"
        >
          <form onSubmit={handleSaveBookingNote} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-gray-700 mb-1">Chọn lịch đặt sân:</label>
              <select
                value={selectedBookingId}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  setSelectedBookingId(id);
                  const found = bookings.find(b => b.vkl_ma_lich_dat === id);
                  setNoteInput(found?.vkl_ghi_chu || '');
                }}
                className="w-full p-2.5 rounded-xl border border-gray-200 bg-white font-medium"
              >
                {bookings.map(b => (
                  <option key={b.vkl_ma_lich_dat} value={b.vkl_ma_lich_dat}>
                    {b.vkl_ma_dat_san} - {b.vkl_ten_nguoi_dat} ({b.vkl_gio_bat_dau} {b.vkl_ngay_dat})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Nội dung ghi chú:</label>
              <textarea
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                rows={3}
                placeholder="Ví dụ: Chuẩn bị 4 vợt thi đấu và nước khoáng lạnh..."
                className="w-full p-2.5 rounded-xl border border-gray-200 outline-none focus:border-emerald-600"
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setIsAddNoteOpen(false)}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl font-bold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#15803d] hover:bg-emerald-700 text-white rounded-xl font-bold shadow-sm cursor-pointer"
              >
                Lưu ghi chú
              </button>
            </div>
          </form>
        </VklModal>
      )}

      {isMaintOpen && (
        <VklModal
          isOpen={true}
          onClose={() => setIsMaintOpen(false)}
          title="Thêm Lịch Bảo Trì Sân"
          subtitle="Tự động khóa đặt lịch trùng giờ trên hệ thống"
          maxWidth="md"
        >
          <form onSubmit={handleCreateMaint} className="space-y-4 text-xs">
            {maintError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold">
                {maintError}
              </div>
            )}
            <div>
              <label className="block font-bold text-gray-700 mb-1">Sân bảo trì *</label>
              <select
                value={maintCourtId}
                onChange={(e) => setMaintCourtId(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-gray-200 bg-white font-semibold"
              >
                {courts.map(c => (
                  <option key={c.vkl_ma_san} value={c.vkl_ma_san}>
                    {c.vkl_ten_san}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Tiêu đề *</label>
              <input
                type="text"
                value={maintTitle}
                onChange={(e) => setMaintTitle(e.target.value)}
                placeholder="VD: Sơn lại vạch sân & bảo dưỡng lưới"
                className="w-full p-2.5 rounded-xl border border-gray-200"
                required
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Ngày *</label>
                <input type="date" value={maintDate} onChange={(e) => setMaintDate(e.target.value)} className="w-full p-2 rounded-xl border border-gray-200" required />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Từ giờ *</label>
                <input type="time" value={maintStart} onChange={(e) => setMaintStart(e.target.value)} className="w-full p-2 rounded-xl border border-gray-200" required />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Đến giờ *</label>
                <input type="time" value={maintEnd} onChange={(e) => setMaintEnd(e.target.value)} className="w-full p-2 rounded-xl border border-gray-200" required />
              </div>
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Nội dung chi tiết</label>
              <textarea
                rows={2}
                value={maintContent}
                onChange={(e) => setMaintContent(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-gray-200"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setIsMaintOpen(false)} className="px-4 py-2 bg-gray-100 rounded-xl font-bold cursor-pointer">
                Hủy
              </button>
              <button type="submit" className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl font-bold cursor-pointer">
                Lưu lịch bảo trì
              </button>
            </div>
          </form>
        </VklModal>
      )}
    </div>
  );
};

