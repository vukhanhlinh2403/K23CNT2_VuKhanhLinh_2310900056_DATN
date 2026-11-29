import React, { useState } from 'react';
import { Search, Calendar, Sparkles, Clock } from 'lucide-react';
import { useVklBooking } from '../../contexts/vklBookingContext';
import { VklCourtCard } from '../../components/court/vklCourtCard';
import { VklSan, CourtType } from '../../types/vkltypes';
import { vklFormatCurrency, vklFormatPeriodLabel, vklFormatTimeHHMM } from '../../utils/vklhelpers';

interface VklCourtListPageProps {
  onNavigate: (view: string, param?: any) => void;
  onSelectCourtForBooking: (court: VklSan) => void;
  onSelectMultipleCourtsForBooking?: (courts: VklSan[]) => void;
}

export const VklCourtListPage: React.FC<VklCourtListPageProps> = ({
  onNavigate,
  onSelectCourtForBooking,
  onSelectMultipleCourtsForBooking
}) => {
  const { courts, pricing } = useVklBooking();
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | CourtType>('all');
  const [sortBy, setSortBy] = useState<'default' | 'desc' | 'indoor_first' | 'outdoor_first'>('default');
  const [multiSelectedIds, setMultiSelectedIds] = useState<number[]>([]);

  const handleToggleMultiSelect = (court: VklSan) => {
    setMultiSelectedIds(prev =>
      prev.includes(court.vkl_ma_san)
        ? prev.filter(id => id !== court.vkl_ma_san)
        : [...prev, court.vkl_ma_san]
    );
  };

  const selectedMultiCourts = courts.filter(c => multiSelectedIds.includes(c.vkl_ma_san));

  const filteredCourts = courts.filter(c => {
    if (searchTerm) {
      const matchName = c.vkl_ten_san.toLowerCase().includes(searchTerm.toLowerCase());
      const matchAddress = c.vkl_dia_chi.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchName && !matchAddress) return false;
    }
    if (typeFilter !== 'all' && c.vkl_loai_san !== typeFilter) {
      return false;
    }
    return true;
  }).sort((a, b) => {
    if (sortBy === 'desc') return b.vkl_so_san - a.vkl_so_san;
    if (sortBy === 'indoor_first') {
      if (a.vkl_loai_san !== b.vkl_loai_san) return a.vkl_loai_san === 'indoor' ? -1 : 1;
      return a.vkl_so_san - b.vkl_so_san;
    }
    if (sortBy === 'outdoor_first') {
      if (a.vkl_loai_san !== b.vkl_loai_san) return a.vkl_loai_san === 'outdoor' ? -1 : 1;
      return a.vkl_so_san - b.vkl_so_san;
    }
    return a.vkl_so_san - b.vkl_so_san;
  });

  const weekdayRates = pricing.filter(p => p.vkl_loai_ngay === 'weekday');
  const weekendRates = pricing.filter(p => p.vkl_loai_ngay === 'weekend');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2.5 py-1 rounded-md mb-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Hệ Thống {courts.length} Sân PicklePro
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Danh Sách Sân & Bảng Giá Thuê
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Chọn sân tiêu chuẩn quốc tế tại 123 Đường Láng, Đống Đa, Hà Nội
          </p>
        </div>

        <button
          onClick={() => onNavigate('booking-visual')}
          className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs sm:text-sm shadow-md transition-all cursor-pointer flex items-center gap-2"
        >
          <Calendar className="w-4 h-4" />
          <span>Xem Lịch Đặt Trực Quan</span>
        </button>
      </div>

      {/* Bảng giá khung giờ chính thức từ CSDL vkl_bang_gia */}
      <div className="bg-white rounded-3xl border border-emerald-100 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-600" />
              <span>Bảng Giá Thuê Sân Chính Thức Theo Khung Giờ (06:00 - 22:00)</span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Áp dụng đồng nhất cho hệ thống sân từ dữ liệu bảng giá chuẩn (Tự động tính khi đặt qua khung giờ chuyển buổi).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 space-y-2.5">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
              Ngày thường (Thứ 2 - Thứ 6)
            </span>
            <div className="divide-y divide-gray-200/70">
              {weekdayRates.map(r => (
                <div key={r.vkl_ma_bang_gia} className="py-2 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-800 block">{vklFormatPeriodLabel(r.vkl_buoi)}</span>
                    <span className="text-[11px] text-gray-500 font-mono">
                      {vklFormatTimeHHMM(r.vkl_gio_bat_dau)} - {vklFormatTimeHHMM(r.vkl_gio_ket_thuc)}
                    </span>
                  </div>
                  <strong className="text-sm font-black text-emerald-700">
                    {vklFormatCurrency(r.vkl_gia_moi_gio)}/giờ
                  </strong>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4 space-y-2.5">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[11px]">
              Cuối tuần (Thứ 7 & Chủ Nhật)
            </span>
            <div className="divide-y divide-amber-200/50">
              {weekendRates.map(r => (
                <div key={r.vkl_ma_bang_gia} className="py-2 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-800 block">{vklFormatPeriodLabel(r.vkl_buoi)}</span>
                    <span className="text-[11px] text-gray-500 font-mono">
                      {vklFormatTimeHHMM(r.vkl_gio_bat_dau)} - {vklFormatTimeHHMM(r.vkl_gio_ket_thuc)}
                    </span>
                  </div>
                  <strong className="text-sm font-black text-amber-700">
                    {vklFormatCurrency(r.vkl_gia_moi_gio)}/giờ
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-gray-100 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm kiếm sân (Sân 1, Sân 2...)..."
            className="w-full text-xs sm:text-sm pl-10 pr-3 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl outline-none focus:border-emerald-600 focus:bg-white transition-all"
          />
        </div>

        {/* Type Filter */}
        <div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="w-full text-xs sm:text-sm px-3.5 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl outline-none focus:border-emerald-600 focus:bg-white cursor-pointer"
          >
            <option value="all">Tất cả loại sân ({courts.length})</option>
            <option value="indoor">Sân Trong Nhà (Indoor)</option>
            <option value="outdoor">Sân Ngoài Trời (Outdoor)</option>
          </select>
        </div>

        {/* Court Sort */}
        <div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="w-full text-xs sm:text-sm px-3.5 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl outline-none focus:border-emerald-600 focus:bg-white cursor-pointer"
          >
            <option value="default">Sắp xếp theo số sân (1 - {courts.length})</option>
            <option value="desc">Sắp xếp số sân ({courts.length} - 1)</option>
            <option value="indoor_first">Ưu tiên Sân Trong Nhà trước</option>
            <option value="outdoor_first">Ưu tiên Sân Ngoài Trời trước</option>
          </select>
        </div>

        {/* Reset filter button */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setSearchTerm('');
              setTypeFilter('all');
              setSortBy('default');
            }}
            className="w-full py-2.5 px-4 rounded-xl border border-gray-200 hover:bg-gray-100 text-gray-700 text-xs font-bold transition-colors cursor-pointer"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      </div>

      {/* Multi-court selection action bar */}
      {selectedMultiCourts.length > 0 && (
        <div className="bg-emerald-900 text-white p-4 rounded-2xl shadow-lg border border-emerald-700 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm">
            <span className="text-emerald-300 font-semibold">Đã chọn đặt cùng lúc: </span>
            <strong className="text-amber-300">
              {selectedMultiCourts.length} sân ({selectedMultiCourts.map(c => c.vkl_ten_san).join(', ')})
            </strong>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMultiSelectedIds([])}
              className="px-3 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-xs font-bold text-emerald-100 cursor-pointer"
            >
              Bỏ chọn
            </button>
            <button
              type="button"
              onClick={() => {
                if (onSelectMultipleCourtsForBooking) {
                  onSelectMultipleCourtsForBooking(selectedMultiCourts);
                } else {
                  onSelectCourtForBooking(selectedMultiCourts[0]);
                }
              }}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-md cursor-pointer"
            >
              Đặt {selectedMultiCourts.length} sân cùng lúc →
            </button>
          </div>
        </div>
      )}

      {/* Court Grid */}
      {filteredCourts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourts.map((court) => (
            <VklCourtCard
              key={court.vkl_ma_san}
              court={court}
              onBook={(c) => onSelectCourtForBooking(c)}
              onViewDetail={(c) => onNavigate('court-detail', c.vkl_ma_san)}
              isMultiSelected={multiSelectedIds.includes(court.vkl_ma_san)}
              onToggleMultiSelect={handleToggleMultiSelect}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 space-y-3">
          <p className="text-gray-500 text-sm">Không tìm thấy sân nào phù hợp với điều kiện tìm kiếm.</p>
          <button
            onClick={() => { setSearchTerm(''); setTypeFilter('all'); }}
            className="text-xs font-bold text-emerald-600 underline"
          >
            Xem lại tất cả {courts.length} sân
          </button>
        </div>
      )}
    </div>
  );
};

