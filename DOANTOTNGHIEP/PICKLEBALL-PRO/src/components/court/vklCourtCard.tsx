import React from 'react';
import { MapPin, Sparkles, ArrowRight, Check } from 'lucide-react';
import { VklSan } from '../../types/vkltypes';
import { vklGetCourtStatusConfig } from '../../utils/vklhelpers';
import { VklButton } from '../common/vklButton';
import { VklBadge } from '../common/vklBadge';

interface VklCourtCardProps {
  court: VklSan;
  onBook: (court: VklSan) => void;
  onViewDetail: (court: VklSan) => void;
  isMultiSelected?: boolean;
  onToggleMultiSelect?: (court: VklSan) => void;
}

export const VklCourtCard: React.FC<VklCourtCardProps> = ({
  court,
  onBook,
  onViewDetail,
  isMultiSelected,
  onToggleMultiSelect
}) => {
  const statusCfg = vklGetCourtStatusConfig(court.vkl_trang_thai);
  const isAvailable = court.vkl_trang_thai === 'available';

  return (
    <div
      className={`bg-white rounded-3xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col group ${
        isMultiSelected ? 'border-2 border-amber-400 ring-2 ring-amber-200/70' : 'border border-gray-100'
      }`}
    >
      {/* Image container */}
      <div className="relative h-52 overflow-hidden bg-slate-100">
        <img
          src={court.vkl_hinh_anh || '/images/courts/pickleball_indoor_court.jpg'}
          alt={court.vkl_ten_san}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
        
        {/* Badges on top */}
        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-white border border-white/10 shadow-xs">
              {court.vkl_loai_san === 'indoor' ? '🏢 Trong nhà' : '☀️ Ngoài trời'}
            </span>
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border shadow-xs ${statusCfg.color}`}>
              {statusCfg.label}
            </span>
          </div>

          {onToggleMultiSelect && isAvailable && (
            <button
              type="button"
              onClick={() => onToggleMultiSelect(court)}
              className={`text-[11px] font-black px-2.5 py-1 rounded-full border shadow-sm transition-all cursor-pointer inline-flex items-center gap-1 ${
                isMultiSelected
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-white/90 hover:bg-amber-50 text-slate-800 border-white/60'
              }`}
              title="Chọn để đặt nhiều sân cùng lúc"
            >
              {isMultiSelected && <Check className="w-3 h-3" />}
              <span>{isMultiSelected ? 'Đã chọn' : '+ Chọn nhiều sân'}</span>
            </button>
          )}
        </div>

      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-black text-slate-900 group-hover:text-emerald-700 transition-colors">
              {court.vkl_ten_san}
            </h3>
            <span className="text-xs font-bold text-gray-400">#Sân {court.vkl_so_san}</span>
          </div>

          <p className="text-xs text-gray-500 mt-1.5 flex items-center gap-1.5 line-clamp-1">
            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{court.vkl_dia_chi}</span>
          </p>

          <p className="text-xs text-gray-600 mt-2.5 line-clamp-2 leading-relaxed">
            {court.vkl_mo_ta}
          </p>

          {/* Amenities tags */}
          {court.vkl_tien_ich && court.vkl_tien_ich.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {court.vkl_tien_ich.slice(0, 3).map((item, idx) => (
                <VklBadge key={idx} variant="emerald" size="sm">
                  <Sparkles className="w-3 h-3 text-emerald-600" />
                  <span>{item}</span>
                </VklBadge>
              ))}
              {court.vkl_tien_ich.length > 3 && (
                <span className="text-[11px] text-gray-400 font-semibold self-center">
                  +{court.vkl_tien_ich.length - 3}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
          <VklButton
            variant="outline"
            size="sm"
            onClick={() => onViewDetail(court)}
          >
            Xem chi tiết
          </VklButton>
          <VklButton
            variant="primary"
            size="sm"
            onClick={() => onBook(court)}
            icon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            Đặt sân ngay
          </VklButton>
        </div>
      </div>
    </div>
  );
};
