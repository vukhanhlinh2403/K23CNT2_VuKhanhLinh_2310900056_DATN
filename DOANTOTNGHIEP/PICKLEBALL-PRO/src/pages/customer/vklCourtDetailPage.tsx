import React, { useState, useMemo, useEffect } from 'react';
import {
  ChevronLeft,
  MapPin,
  Zap
} from 'lucide-react';
import { useVklBooking } from '../../contexts/vklBookingContext';
import { vklApi } from '../../services/vklapi';
import {
  vklFormatCurrency,
  vklCalculateSlotPricing
} from '../../utils/vklhelpers';
import { VklButton } from '../../components/common/vklButton';
import { VklSan } from '../../types/vkltypes';

interface VklCourtDetailPageProps {
  courtId: number;
  onNavigate: (view: string, param?: any) => void;
  onBookCourt: (court: VklSan, date: string, time: string) => void;
}

const SLOT_RANGES = [
  '06:00 - 08:00',
  '08:00 - 10:00',
  '10:00 - 12:00',
  '12:00 - 14:00',
  '14:00 - 16:00',
  '16:00 - 18:00',
  '18:00 - 20:00',
  '20:00 - 22:00'
];

export const VklCourtDetailPage: React.FC<VklCourtDetailPageProps> = ({
  courtId,
  onNavigate,
  onBookCourt
}) => {
  const { courts, bookings, pricing } = useVklBooking();
  const court = courts.find(c => c.vkl_ma_san === courtId) || courts[0];

  // Lấy ngày hôm nay theo giờ địa phương để loại bỏ các ngày đã qua
  const todayStr = (() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  })();
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedHour, setSelectedHour] = useState<string>('08:00 - 10:00');
  const safeSelectedDate = selectedDate >= todayStr ? selectedDate : todayStr;

  const [serverCourtSlots, setServerCourtSlots] = useState<{
    bookedSlots: Array<{ start: string; end: string; status: string }>;
    maintenanceSlots: Array<{ id: number; title: string; startDateTime: string; endDateTime: string }>;
  } | null>(null);

  useEffect(() => {
    if (!court?.vkl_ma_san || !safeSelectedDate) return;
    let cancelled = false;
    const loadSlots = async () => {
      const map = await vklApi.fetchCourtSlotsForDate([court.vkl_ma_san], safeSelectedDate);
      if (!cancelled) {
        setServerCourtSlots(map[court.vkl_ma_san] || null);
      }
    };
    void loadSlots();
    const onSynced = () => void loadSlots();
    window.addEventListener('picklepro_backend_synced', onSynced);
    return () => {
      cancelled = true;
      window.removeEventListener('picklepro_backend_synced', onSynced);
    };
  }, [court?.vkl_ma_san, safeSelectedDate, bookings]);

  // Chỉ giữ lại ngày hôm nay và các ngày kế tiếp trong tuần (xóa ngày đã qua)
  const weekDays = useMemo(() => {
    try {
      const safeDate = selectedDate >= todayStr ? selectedDate : todayStr;
      const [year, month, day] = safeDate.split('-').map(Number);
      const current = new Date(year, month - 1, day);
      const dayOfWeek = current.getDay();
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const monday = new Date(current);
      monday.setDate(current.getDate() + diffToMonday);

      const dayMeta = [
        { name: 'Thứ 2', shortName: 'T2' },
        { name: 'Thứ 3', shortName: 'T3' },
        { name: 'Thứ 4', shortName: 'T4' },
        { name: 'Thứ 5', shortName: 'T5' },
        { name: 'Thứ 6', shortName: 'T6' },
        { name: 'Thứ 7', shortName: 'T7' },
        { name: 'Chủ Nhật', shortName: 'CN' }
      ];

      return dayMeta
        .map((meta, idx) => {
          const d = new Date(monday);
          d.setDate(monday.getDate() + idx);
          const y = d.getFullYear();
          const m = String(d.getMonth() + 1).padStart(2, '0');
          const dateNum = String(d.getDate()).padStart(2, '0');
          const dateStr = `${y}-${m}-${dateNum}`;
          return {
            ...meta,
            dateStr,
            displayDate: `${dateNum}/${m}`,
            isSelected: dateStr === safeDate
          };
        })
        .filter((item) => item.dateStr >= todayStr);
    } catch {
      return [];
    }
  }, [selectedDate, todayStr]);

  const gallery = useMemo(() => [
    court?.vkl_hinh_anh || '/images/courts/pickleball_indoor_court.jpg',
    '/images/courts/pickleball_center_court.jpg',
    '/images/courts/pickleball_outdoor_court.jpg',
    '/images/courts/pickleball_training_court.jpg',
    '/images/courts/pickleball_evening_court.jpg'
  ], [court?.vkl_hinh_anh]);

  const [activeImg, setActiveImg] = useState(gallery[0]);

  if (!court) return null;

  // Tính tình trạng thực (bảo trì, đã đặt từ bộ nhớ & MySQL) & giá động cho từng khung giờ theo DB
  const timeSlots = SLOT_RANGES.map((slot) => {
    const [start, end] = slot.split(' - ');
    const isLocalBooked = bookings.some(b => {
      if (b.vkl_ma_san !== court.vkl_ma_san || String(b.vkl_ngay_dat || '').slice(0, 10) !== safeSelectedDate) return false;
      if (b.vkl_trang_thai === 'cancelled') return false;
      return !(end <= b.vkl_gio_bat_dau.slice(0, 5) || start >= b.vkl_gio_ket_thuc.slice(0, 5));
    });
    const isServerBooked = Boolean(
      serverCourtSlots?.bookedSlots.some(s => !(end <= s.start || start >= s.end))
    );
    const isBooked = isLocalBooked || isServerBooked;

    const slotStartDT = `${safeSelectedDate} ${start}:00`;
    const slotEndDT = `${safeSelectedDate} ${end}:00`;
    const isServerMaint = Boolean(
      serverCourtSlots?.maintenanceSlots.some(m => m.startDateTime < slotEndDT && m.endDateTime > slotStartDT)
    );
    const maint = vklApi.isSlotInMaintenance(court.vkl_ma_san, safeSelectedDate, start, end) || isServerMaint;
    const slotCalc = vklCalculateSlotPricing(safeSelectedDate, start, end, pricing);
    const available = court.vkl_trang_thai === 'available' && !isBooked && !maint;
    const statusLabel = court.vkl_trang_thai !== 'available'
      ? 'Bảo trì'
      : maint
        ? 'Bảo trì'
        : isBooked
          ? 'Đã đặt'
          : 'Còn trống';

    return {
      slot,
      available,
      statusLabel,
      totalAmount: slotCalc.totalAmount
    };
  });

  const [selStart, selEnd] = selectedHour.split(' - ');
  const selectedPricing = vklCalculateSlotPricing(selectedDate, selStart, selEnd, pricing);
  const selectedSlotInfo = timeSlots.find(s => s.slot === selectedHour);

  const handleBookingClick = () => {
    if (!selectedSlotInfo?.available) return;
    const [start] = selectedHour.split(' - ');
    onBookCourt(court, selectedDate, start);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 pb-20">
      {/* Back button */}
      <div>
        <button
          onClick={() => onNavigate('court-list')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-emerald-700 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Quay lại danh sách sân</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Column: Gallery & Details */}
        <div className="lg:col-span-7 space-y-6">
          {/* Main big image */}
          <div className="rounded-3xl overflow-hidden border border-gray-100 shadow-md bg-slate-900 h-96 relative">
            <img
              src={activeImg}
              alt={court.vkl_ten_san}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute top-4 left-4 flex gap-2">
              <span className="text-xs font-bold px-3 py-1 bg-slate-950/80 backdrop-blur-md text-white rounded-full">
                {court.vkl_loai_san === 'indoor' ? '🏢 Trong nhà' : '☀️ Ngoài trời'}
              </span>
              <span className="text-xs font-bold px-3 py-1 bg-emerald-600 text-white rounded-full">
                Tiêu chuẩn USAPA
              </span>
            </div>
          </div>

          {/* Thumbnail list */}
          <div className="grid grid-cols-5 gap-3">
            {gallery.map((img, idx) => (
              <div
                key={idx}
                onClick={() => setActiveImg(img)}
                className={`h-20 rounded-2xl overflow-hidden border-2 cursor-pointer transition-all ${
                  activeImg === img ? 'border-emerald-600 ring-2 ring-emerald-200' : 'border-gray-200 hover:border-gray-300 opacity-70 hover:opacity-100'
                }`}
              >
                <img src={img} alt="thumb" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>

          {/* Court Info */}
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-4">
              <div>
                <h1 className="text-2xl font-black text-slate-900">{court.vkl_ten_san}</h1>
                <p className="text-xs text-gray-500 flex items-center gap-1.5 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{court.vkl_dia_chi}</span>
                </p>
              </div>
            </div>

            {/* Badges row */}
            <div className="flex flex-wrap gap-2 text-xs font-semibold text-gray-700">
              <span className="px-3 py-1 rounded-xl bg-gray-100">
                {court.vkl_loai_san === 'indoor' ? '🏢 Trong nhà' : '☀️ Ngoài trời'}
              </span>
              <span className="px-3 py-1 rounded-xl bg-gray-100">⭐ Tiêu chuẩn USAPA</span>
              <span className="px-3 py-1 rounded-xl bg-gray-100">🚿 Có phòng tắm & WC</span>
              <span className="px-3 py-1 rounded-xl bg-gray-100">🅿️ Bãi giữ xe ô tô/xe máy</span>
              <span className="px-3 py-1 rounded-xl bg-gray-100">💡 Đèn LED 4K chống lóa</span>
            </div>

            {/* Description */}
            <div className="space-y-2 pt-2">
              <h4 className="text-sm font-bold text-gray-900">Mô tả sân thi đấu:</h4>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                {court.vkl_mo_ta}
              </p>
              <p className="text-xs text-gray-500 leading-relaxed">
                Kích thước: <strong>{court.vkl_kich_thuoc || '6.1m x 13.4m'}</strong>. Hệ thống sàn phủ lớp acrylic 5 lớp giảm chấn thương đầu gối, bóng nảy ổn định và chuẩn xác. Phù hợp cho cả luyện tập giao lưu và thi đấu giải phong trào.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Time Slot Selection */}
        <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-gray-100 shadow-xl space-y-6 sticky top-28">
          <div>
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider block">
              Đặt sân nhanh
            </span>
            <h3 className="text-lg font-black text-slate-900 mt-1">Chọn ngày và giờ chơi</h3>
          </div>

          {/* Date Picker Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-gray-700">Ngày đặt sân</label>
              <span className="text-[11px] font-semibold text-emerald-700">Thứ 2 - Chủ Nhật</span>
            </div>
            <input
              type="date"
              min={todayStr}
              value={selectedDate >= todayStr ? selectedDate : todayStr}
              onChange={(e) => {
                if (e.target.value) {
                  setSelectedDate(e.target.value >= todayStr ? e.target.value : todayStr);
                }
              }}
              className="w-full text-sm px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-emerald-600 focus:bg-white font-semibold cursor-pointer"
            />

            {/* Dải chọn nhanh các ngày từ hôm nay trở đi */}
            <div
              className={`grid gap-1 pt-1 ${
                weekDays.length <= 1
                  ? 'grid-cols-1'
                  : weekDays.length === 2
                  ? 'grid-cols-2'
                  : weekDays.length === 3
                  ? 'grid-cols-3'
                  : weekDays.length === 4
                  ? 'grid-cols-4'
                  : weekDays.length === 5
                  ? 'grid-cols-5'
                  : weekDays.length === 6
                  ? 'grid-cols-6'
                  : 'grid-cols-7'
              }`}
            >
              {weekDays.map((day) => (
                <button
                  key={day.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(day.dateStr)}
                  className={`py-1.5 px-0.5 rounded-xl text-center text-xs transition-all cursor-pointer border ${
                    day.isSelected
                      ? 'bg-emerald-700 text-white font-bold border-emerald-800 shadow-sm ring-2 ring-emerald-300'
                      : 'bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200'
                  }`}
                  title={`${day.name} (${day.displayDate})`}
                >
                  <span className="block text-[10px] uppercase font-bold opacity-80">{day.shortName}</span>
                  <span className="block text-[11px] font-semibold">{day.displayDate}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Time Slots 2-columns */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-gray-700">Khung giờ tập luyện (2 tiếng / ca)</label>
            <div className="grid grid-cols-2 gap-2.5">
              {timeSlots.map(({ slot, available, statusLabel, totalAmount }) => {
                const isSelected = selectedHour === slot;
                return (
                  <button
                    key={slot}
                    disabled={!available}
                    onClick={() => setSelectedHour(slot)}
                    className={`py-2.5 px-2 text-xs font-bold rounded-xl border transition-all cursor-pointer text-center ${
                      !available
                        ? 'bg-rose-50 border-rose-200 text-rose-400 cursor-not-allowed'
                        : isSelected
                        ? 'bg-emerald-600 border-emerald-600 text-white shadow-md'
                        : 'bg-white border-gray-200 text-gray-700 hover:border-emerald-300 hover:bg-emerald-50/50'
                    }`}
                  >
                    <span className={!available ? 'line-through block' : 'block'}>{slot}</span>
                    <span className={`block text-[10px] font-semibold mt-0.5 ${isSelected ? 'text-emerald-100' : available ? 'text-emerald-700' : 'text-rose-500'}`}>
                      {available ? vklFormatCurrency(totalAmount) : statusLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Summary */}
          <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600">Sân đã chọn:</span>
              <strong className="text-slate-900">{court.vkl_ten_san}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Khung giờ:</span>
              <strong className="text-emerald-700">{selectedHour}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Loại ngày áp dụng:</span>
              <strong className="text-slate-800">
                {selectedPricing.dayType === 'weekend' ? 'Cuối tuần (T7 - CN)' : 'Ngày thường (T2 - T6)'}
              </strong>
            </div>
            <div className="flex justify-between border-t border-emerald-200/60 pt-2 text-sm">
              <span className="font-bold text-gray-800">Tạm tính ({selectedPricing.totalHours} giờ):</span>
              <strong className="font-black text-emerald-700">
                {vklFormatCurrency(selectedPricing.totalAmount)}
              </strong>
            </div>
          </div>

          {/* Nút đặt sân */}
          <div className="space-y-2">
            <VklButton
              variant="amber"
              className="w-full py-4 text-base font-black shadow-lg"
              onClick={handleBookingClick}
              disabled={!selectedSlotInfo?.available}
              icon={<Zap className="w-5 h-5 text-slate-950" />}
            >
              {selectedSlotInfo?.available ? 'Đặt Sân Ngay Bây Giờ' : 'Khung giờ đã có lịch / bảo trì'}
            </VklButton>
            <button
              onClick={() => onNavigate('booking-visual')}
              className="w-full text-center py-2 text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
            >
              Hoặc xem lịch toàn bộ {courts.length} sân trực quan →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

