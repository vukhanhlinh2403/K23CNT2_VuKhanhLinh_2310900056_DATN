import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Info,
  Sliders,
  CheckCircle2,
  Clock,
  Zap,
  X
} from 'lucide-react';
import { VklSan, VklLichDatSan, VklBookingSlotItem } from '../../types/vkltypes';
import {
  vklFormatCurrency,
  vklGetHourRate,
  vklCalculateSlotPricing
} from '../../utils/vklhelpers';
import { useVklBooking } from '../../contexts/vklBookingContext';
import { vklApi } from '../../services/vklapi';

export interface VklCampaignVisualInfo {
  campaign?: 'swin_q7' | 'coco_summer' | 'competition' | string;
  promoCode?: string;
  facilityName?: string;
  targetDate?: string;
  defaultHours?: string[];
  isCompetition?: boolean;
  note?: string;
  gift?: string;
}

interface VklVisualTimelineGridProps {
  courts: VklSan[];
  bookings: VklLichDatSan[];
  selectedDate: string;
  onDateChange: (date: string) => void;
  campaignParams?: VklCampaignVisualInfo | null;
  onProceedToBook: (selectedSlot: {
    courtId: number;
    courtName: string;
    date: string;
    startTime: string;
    endTime: string;
    pricePerHour: number;
    selectedHours: string[];
    totalHours: number;
    promoCode?: string;
    note?: string;
    isCompetition?: boolean;
    gift?: string;
    items?: VklBookingSlotItem[];
  }) => void;
  onViewPriceTable?: () => void;
  onOpenVouchers?: () => void;
}

export const VklVisualTimelineGrid: React.FC<VklVisualTimelineGridProps> = ({
  courts,
  bookings,
  selectedDate,
  onDateChange,
  campaignParams,
  onProceedToBook,
  onViewPriceTable,
  onOpenVouchers
}) => {
  const { pricing } = useVklBooking();

  // Giờ hoạt động chuẩn 06:00 -> 22:00 (16 khung giờ bắt đầu từ 06:00 đến 21:00)
  const hours = useMemo(() => {
    const list = [];
    for (let h = 6; h <= 21; h++) {
      const hStr = h < 10 ? `0${h}:00` : `${h}:00`;
      list.push(hStr);
    }
    return list;
  }, []);

  // Chọn nhiều sân & nhiều giờ cùng lúc: Record<courtId, sortedHours[]>
  const [selectedSlotsByCourt, setSelectedSlotsByCourt] = useState<Record<number, string[]>>(() => {
    const firstId = courts[0]?.vkl_ma_san || 1;
    return { [firstId]: ['08:00', '09:00'] };
  });
  const [activeCourtId, setActiveCourtId] = useState<number | null>(courts[0]?.vkl_ma_san || 1);

  // Thanh trượt thu phóng lưới lịch
  const [timelineZoom, setTimelineZoom] = useState<number>(40);

  // Lấy chuỗi ngày hôm nay theo giờ địa phương (YYYY-MM-DD)
  const todayStr = (() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  })();

  // Nếu ngày đang chọn rơi vào quá khứ -> tự động đưa về hôm nay
  useEffect(() => {
    if (selectedDate && selectedDate < todayStr) {
      onDateChange(todayStr);
      setSelectedSlotsByCourt({});
    }
  }, [selectedDate, todayStr, onDateChange]);

  const effectiveSelectedDate = selectedDate && selectedDate >= todayStr ? selectedDate : todayStr;

  // Khung giờ đã đặt & bảo trì tải trực tiếp từ MySQL cho ngày đang xem (hiển thị lịch đặt của mọi tài khoản)
  const [serverSlotsByCourt, setServerSlotsByCourt] = useState<
    Record<
      number,
      {
        bookedSlots: Array<{ start: string; end: string; status: string }>;
        maintenanceSlots: Array<{ id: number; title: string; startDateTime: string; endDateTime: string }>;
      }
    >
  >({});

  useEffect(() => {
    let cancelled = false;
    const courtIds = courts.map(c => c.vkl_ma_san).filter(Boolean);
    if (courtIds.length === 0 || !effectiveSelectedDate) return;

    const loadServerSlots = async () => {
      const slotsMap = await vklApi.fetchCourtSlotsForDate(courtIds, effectiveSelectedDate);
      if (!cancelled) {
        setServerSlotsByCourt(slotsMap);
      }
    };

    void loadServerSlots();
    const handleSynced = () => void loadServerSlots();
    window.addEventListener('picklepro_backend_synced', handleSynced);
    return () => {
      cancelled = true;
      window.removeEventListener('picklepro_backend_synced', handleSynced);
    };
  }, [courts, effectiveSelectedDate, bookings]);

  // Tính các ngày từ Thứ 2 đến Chủ Nhật của tuần đang chọn, sau đó xóa những ngày đã qua (chỉ giữ hôm nay và các ngày kế tiếp)
  const weekDays = useMemo(() => {
    try {
      const [year, month, day] = effectiveSelectedDate.split('-').map(Number);
      const current = new Date(year, month - 1, day);

      const dayOfWeek = current.getDay(); // 0 là Chủ Nhật, 1 là Thứ Hai...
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

          const isToday = dateStr === todayStr;
          const isSelected = dateStr === effectiveSelectedDate;

          return {
            ...meta,
            dateStr,
            displayDate: `${dateNum}/${m}`,
            dayNum: dateNum,
            monthNum: m,
            year: y,
            isToday,
            isSelected
          };
        })
        // Loại bỏ hoàn toàn các ngày đã qua trước hôm nay
        .filter((item) => item.dateStr >= todayStr);
    } catch {
      return [];
    }
  }, [effectiveSelectedDate, todayStr]);

  // Chuyển sang đầu tuần kế tiếp (Thứ 2 tuần sau)
  const handleNextWeek = () => {
    try {
      const [year, month, day] = effectiveSelectedDate.split('-').map(Number);
      const current = new Date(year, month - 1, day);
      const dayOfWeek = current.getDay();
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const nextMonday = new Date(current);
      nextMonday.setDate(current.getDate() + diffToMonday + 7);
      const y = nextMonday.getFullYear();
      const m = String(nextMonday.getMonth() + 1).padStart(2, '0');
      const dateNum = String(nextMonday.getDate()).padStart(2, '0');
      const nextDateStr = `${y}-${m}-${dateNum}`;
      onDateChange(nextDateStr >= todayStr ? nextDateStr : todayStr);
      setSelectedSlotsByCourt({});
    } catch (e) {
      console.error(e);
    }
  };

  const handleToday = () => {
    onDateChange(todayStr);
    setSelectedSlotsByCourt({});
  };

  const handleSelectDay = (dateStr: string) => {
    // Chặn chọn ngày đã qua
    const safeDate = dateStr >= todayStr ? dateStr : todayStr;
    onDateChange(safeDate);
    setSelectedSlotsByCourt({});
  };

  // Kiểm tra trạng thái khung giờ theo CSDL: bảo trì sân & lịch đặt thực tế
  const getSlotStatus = (
    courtId: number,
    hourStr: string
  ): { type: 'available' | 'booked' | 'locked' | 'event'; label?: string; badge?: string } => {
    const court = courts.find(c => c.vkl_ma_san === courtId);
    if (court && court.vkl_trang_thai !== 'available') {
      return {
        type: 'locked' as const,
        label: court.vkl_trang_thai === 'maintenance' ? 'Bảo trì' : 'Tạm ngưng'
      };
    }

    const hourNum = parseInt(hourStr.split(':')[0], 10);
    const nextHourStr = `${String(hourNum + 1).padStart(2, '0')}:00`;

    // Kiểm tra lịch bảo trì vkl_bao_tri_san (cả cục bộ và MySQL)
    const maint = vklApi.isSlotInMaintenance(courtId, effectiveSelectedDate, hourStr, nextHourStr);
    if (maint) {
      return {
        type: 'locked' as const,
        label: 'Bảo trì',
        badge: maint.vkl_tieu_de
      };
    }

    const serverCourtSlots = serverSlotsByCourt[courtId];
    if (serverCourtSlots) {
      const slotStart = `${effectiveSelectedDate} ${hourStr}:00`;
      const slotEnd = `${effectiveSelectedDate} ${nextHourStr}:00`;
      const serverMaint = serverCourtSlots.maintenanceSlots.find(
        m => m.startDateTime < slotEnd && m.endDateTime > slotStart
      );
      if (serverMaint) {
        return {
          type: 'locked' as const,
          label: 'Bảo trì',
          badge: serverMaint.title
        };
      }
    }

    // Kiểm tra đơn đặt sân vkl_lich_dat_san trong bộ nhớ (bao gồm đơn mới đặt)
    const existing = bookings.find(b => {
      const bDate = String(b.vkl_ngay_dat || '').slice(0, 10);
      if (b.vkl_ma_san !== courtId || bDate !== effectiveSelectedDate) return false;
      if (b.vkl_trang_thai === 'cancelled') return false;
      const bStart = parseInt(b.vkl_gio_bat_dau.split(':')[0], 10);
      const bEnd = parseInt(b.vkl_gio_ket_thuc.split(':')[0], 10);
      return hourNum >= bStart && hourNum < bEnd;
    });

    if (existing) {
      return {
        type: 'booked' as const,
        label: 'Đã đặt',
        badge: existing.vkl_ten_nguoi_dat
      };
    }

    // Kiểm tra khung giờ đã đặt trực tiếp từ MySQL (/bookings/check-slots) cho tất cả tài khoản
    if (serverCourtSlots) {
      const serverBooked = serverCourtSlots.bookedSlots.find(s => {
        const sStart = parseInt(s.start.split(':')[0], 10);
        const sEnd = parseInt(s.end.split(':')[0], 10);
        return hourNum >= sStart && hourNum < sEnd;
      });
      if (serverBooked) {
        return {
          type: 'booked' as const,
          label: 'Đã đặt'
        };
      }
    }

    return { type: 'available' as const };
  };

  // Xử lý tích chọn nhiều sân & nhiều giờ cùng lúc
  const handleSlotClick = (courtId: number, hourStr: string) => {
    const status = getSlotStatus(courtId, hourStr);
    if (status.type !== 'available') return;

    setActiveCourtId(courtId);
    setSelectedSlotsByCourt(prev => {
      const currentHours = prev[courtId] || [];
      let nextHours: string[];
      if (currentHours.includes(hourStr)) {
        nextHours = currentHours.filter(h => h !== hourStr);
      } else {
        nextHours = [...currentHours, hourStr].sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
      }

      if (nextHours.length === 0) {
        const copy = { ...prev };
        delete copy[courtId];
        return copy;
      }
      return {
        ...prev,
        [courtId]: nextHours
      };
    });
  };

  // Chọn nhanh các ca liên tiếp (2 giờ, 3 giờ) trên sân đang thao tác (giữ nguyên các sân khác)
  const handleQuickPreset = (count: number) => {
    const firstSelectedCourtId = Object.keys(selectedSlotsByCourt).map(Number)[0];
    const targetCourtId =
      activeCourtId ||
      firstSelectedCourtId ||
      courts.find(c => c.vkl_trang_thai === 'available')?.vkl_ma_san;
    if (!targetCourtId) return;

    const available = hours.filter(h => getSlotStatus(targetCourtId, h).type === 'available');
    if (available.length >= count) {
      let picked = available.slice(0, count);
      for (let i = 0; i <= available.length - count; i++) {
        let isConsecutive = true;
        const candidate: string[] = [];
        for (let j = 0; j < count; j++) {
          const expectedH = parseInt(available[i].split(':')[0], 10) + j;
          const matched = available.find(h => parseInt(h.split(':')[0], 10) === expectedH);
          if (!matched) {
            isConsecutive = false;
            break;
          }
          candidate.push(matched);
        }
        if (isConsecutive && candidate.length === count) {
          picked = candidate;
          break;
        }
      }
      setActiveCourtId(targetCourtId);
      setSelectedSlotsByCourt(prev => ({
        ...prev,
        [targetCourtId]: picked
      }));
    }
  };

  const handleClearCourt = (courtId: number) => {
    setSelectedSlotsByCourt(prev => {
      const copy = { ...prev };
      delete copy[courtId];
      return copy;
    });
  };

  const handleClearSelection = () => {
    setSelectedSlotsByCourt({});
  };

  // Active campaign: ONLY active when campaignParams is explicitly passed from Highlights (Mục nổi bật)
  // When user clicks "Đặt sân trực quan" normally, activeCampaign is strictly 'standard'!
  const activeCampaign = useMemo<'standard' | 'swin_q7' | 'coco_summer' | 'competition'>(() => {
    if (!campaignParams || !campaignParams.campaign) return 'standard';
    if (campaignParams.campaign === 'swin_q7') return 'swin_q7';
    if (campaignParams.campaign === 'coco_summer') return 'coco_summer';
    if (campaignParams.campaign === 'competition') return 'competition';
    return 'standard';
  }, [campaignParams]);

  useEffect(() => {
    const defaultCourtId = courts[0]?.vkl_ma_san || 1;
    const defaultHrs = campaignParams?.defaultHours && campaignParams.defaultHours.length > 0
      ? campaignParams.defaultHours
      : ['08:00', '09:00'];
    setSelectedSlotsByCourt({ [defaultCourtId]: defaultHrs });
    setActiveCourtId(defaultCourtId);
  }, [campaignParams]);

  const { isWeekend, isWeekday, dayOfWeekName } = useMemo(() => {
    try {
      const parts = selectedDate.split('-').map(Number);
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      const dow = d.getDay(); // 0 là Chủ Nhật, 6 là Thứ Bảy
      const names = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
      return {
        isWeekend: dow === 0 || dow === 6,
        isWeekday: dow >= 1 && dow <= 5,
        dayOfWeekName: names[dow] || 'Thứ 2'
      };
    } catch {
      return { isWeekend: false, isWeekday: true, dayOfWeekName: 'Thứ 2' };
    }
  }, [selectedDate]);

  const isSwinQ7 = activeCampaign === 'swin_q7';
  const isCocoSummer = activeCampaign === 'coco_summer';
  const isCompetitionCampaign = activeCampaign === 'competition';
  const isHighlightPromoActive = isSwinQ7 || isCocoSummer || isCompetitionCampaign;

  const facilityTitle = useMemo(() => {
    if (isSwinQ7) return 'CỤM 26 SÂN SWIN PICKLEBALL QUẬN 7 (555 TRẦN XUÂN SOẠN)';
    if (isCocoSummer) return 'COCO PICKLECLUB (GIẢI NHIỆT MÙA HÈ - KHL THỂ THAO)';
    if (isCompetitionCampaign) return 'SWIN PICKLEBALL CLUB (CHUẨN THI ĐẤU - 123 ĐƯỜNG LÁNG)';
    return 'ĐẶT LỊCH THEO SÂN - TRỰC QUAN';
  }, [isSwinQ7, isCocoSummer, isCompetitionCampaign]);

  // Danh sách các sân đang được chọn (lọc các giờ vẫn còn hợp lệ ở ngày hiện tại)
  const selectedCourtEntries = useMemo(() => {
    return courts
      .map(court => {
        const rawHours = selectedSlotsByCourt[court.vkl_ma_san] || [];
        const validSortedHours = [...rawHours]
          .filter(h => getSlotStatus(court.vkl_ma_san, h).type === 'available')
          .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
        return { court, hours: validSortedHours };
      })
      .filter(entry => entry.hours.length > 0);
  }, [courts, selectedSlotsByCourt, effectiveSelectedDate, bookings, serverSlotsByCourt]);

  // Gom các giờ liên tiếp của từng sân thành từng khung đặt (tránh tính chèn vào giờ đã đặt ở giữa)
  const selectedSlotItems = useMemo<VklBookingSlotItem[]>(() => {
    const items: VklBookingSlotItem[] = [];
    selectedCourtEntries.forEach(({ court, hours: courtHours }) => {
      let group: string[] = [];
      const flushGroup = () => {
        if (group.length === 0) return;
        const startTime = group[0];
        const lastH = parseInt(group[group.length - 1].split(':')[0], 10) + 1;
        const endTime = `${String(lastH).padStart(2, '0')}:00`;
        const slotCalc = vklCalculateSlotPricing(effectiveSelectedDate, startTime, endTime, pricing);
        items.push({
          courtId: court.vkl_ma_san,
          courtName: court.vkl_ten_san,
          startTime,
          endTime,
          selectedHours: [...group],
          totalHours: group.length,
          pricePerHour: slotCalc.averageRate || 70000
        });
        group = [];
      };

      courtHours.forEach(h => {
        if (group.length === 0) {
          group.push(h);
        } else {
          const prevH = parseInt(group[group.length - 1].split(':')[0], 10);
          const curH = parseInt(h.split(':')[0], 10);
          if (curH === prevH + 1) {
            group.push(h);
          } else {
            flushGroup();
            group.push(h);
          }
        }
      });
      flushGroup();
    });
    return items;
  }, [selectedCourtEntries, effectiveSelectedDate, pricing]);

  const totalSelectedCourts = selectedCourtEntries.length;
  const totalSelectedHours = selectedCourtEntries.reduce((sum, e) => sum + e.hours.length, 0);
  const canProceed = selectedSlotItems.length > 0 && totalSelectedHours > 0;
  const primaryCourt = selectedCourtEntries[0]?.court || courts[0];
  const primaryItem = selectedSlotItems[0];

  // Helper tính ưu đãi cho từng giờ chơi cụ thể
  const getSlotPromoInfo = (hourStr: string, courtPrice: number) => {
    const hNum = parseInt(hourStr.split(':')[0], 10);

    // 1. SWIN Pickleball Quận 7: T7 & CN trong 08:00 - 16:00 giảm 30%, ngày thường giá cũ
    if (isSwinQ7) {
      if (isWeekend && hNum >= 8 && hNum < 16) {
        const discounted = Math.round(courtPrice * 0.7);
        return {
          hasPromo: true,
          tag: '-30%',
          label: 'Giảm 30%',
          price: discounted,
          originalPrice: courtPrice,
          savings: courtPrice - discounted
        };
      } else {
        return {
          hasPromo: false,
          tag: null,
          label: 'Giá cũ',
          price: courtPrice,
          originalPrice: courtPrice,
          savings: 0
        };
      }
    }

    // 2. Coco Giải nhiệt mùa hè: T2 - T6 trong 06:00 - 12:00 đồng giá 110k/giờ, các giờ còn lại giá như cũ
    if (isCocoSummer) {
      if (isWeekday && hNum >= 6 && hNum < 12) {
        const specialRate = Math.min(courtPrice, 110000);
        return {
          hasPromo: true,
          tag: '110k/h',
          label: '110.000đ/h',
          price: specialRate,
          originalPrice: courtPrice,
          savings: Math.max(0, courtPrice - specialRate)
        };
      } else {
        return {
          hasPromo: false,
          tag: null,
          label: 'Giá cũ',
          price: courtPrice,
          originalPrice: courtPrice,
          savings: 0
        };
      }
    }

    return {
      hasPromo: false,
      tag: null,
      label: '',
      price: courtPrice,
      originalPrice: courtPrice,
      savings: 0
    };
  };

  // Tổng tiền tất cả sân + giờ được chọn (đã tính theo bảng vkl_bang_gia & ưu đãi)
  const { calculatedCourtTotal, calculatedOriginalTotal, totalSavings, hasDiscountApplied, averagePricePerHour } = useMemo(() => {
    if (selectedCourtEntries.length === 0 || totalSelectedHours === 0) {
      return {
        calculatedCourtTotal: 0,
        calculatedOriginalTotal: 0,
        totalSavings: 0,
        hasDiscountApplied: false,
        averagePricePerHour: 70000
      };
    }

    let actualTotal = 0;
    let originalTotal = 0;

    selectedCourtEntries.forEach(entry => {
      entry.hours.forEach(h => {
        const hourRate = vklGetHourRate(effectiveSelectedDate, h, pricing);
        const info = getSlotPromoInfo(h, hourRate);
        actualTotal += info.price;
        originalTotal += info.originalPrice;
      });
    });

    return {
      calculatedCourtTotal: actualTotal,
      calculatedOriginalTotal: originalTotal,
      totalSavings: originalTotal - actualTotal,
      hasDiscountApplied: originalTotal > actualTotal,
      averagePricePerHour: Math.round(originalTotal / totalSelectedHours)
    };
  }, [selectedCourtEntries, totalSelectedHours, effectiveSelectedDate, pricing, isSwinQ7, isCocoSummer, isWeekend, isWeekday]);

  const handleNext = () => {
    if (!canProceed || !primaryCourt || !primaryItem) return;

    let promoCodeToPass = campaignParams?.promoCode;
    let noteToPass = campaignParams?.note;
    let isCompToPass = campaignParams?.isCompetition || isCompetitionCampaign;
    let giftToPass = campaignParams?.gift;

    if (isSwinQ7) {
      promoCodeToPass = 'SWIN105K';
    } else if (isCocoSummer) {
      promoCodeToPass = 'COCO110K';
    } else if (isCompetitionCampaign) {
      promoCodeToPass = 'PICKLE80K';
      isCompToPass = true;
      noteToPass = noteToPass ? (noteToPass.toLowerCase().includes('thi đấu') ? noteToPass : `${noteToPass} (để thi đấu)`) : 'để thi đấu';
      giftToPass = 'Tặng kèm 02 chai nước khoáng mát lạnh miễn phí (Đặc quyền thi đấu)';
    }

    const summaryCourtName =
      totalSelectedCourts > 1
        ? `${totalSelectedCourts} sân (${selectedCourtEntries.map(e => e.court.vkl_ten_san).join(', ')})`
        : primaryCourt.vkl_ten_san;

    onProceedToBook({
      courtId: primaryCourt.vkl_ma_san,
      courtName: summaryCourtName,
      date: effectiveSelectedDate,
      startTime: primaryItem.startTime,
      endTime: primaryItem.endTime,
      pricePerHour: averagePricePerHour,
      selectedHours: selectedCourtEntries.length === 1 ? selectedCourtEntries[0].hours : [],
      totalHours: totalSelectedHours,
      promoCode: promoCodeToPass,
      note: noteToPass,
      isCompetition: isCompToPass,
      gift: giftToPass,
      items: selectedSlotItems
    });
  };

  return (
    <div className="w-full max-w-5xl mx-auto bg-emerald-900 text-white rounded-3xl shadow-2xl overflow-hidden border border-emerald-800 flex flex-col">
      {/* 1. Header Bar matching screenshot: ĐẶT LỊCH THEO SÂN - TRỰC QUAN */}
      <div className="bg-emerald-800 px-5 py-4 border-b border-emerald-700/60 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => window.history.back()}
            className="p-1.5 rounded-full hover:bg-emerald-700 text-white transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div>
            <h2 className="text-base sm:text-lg md:text-xl font-black uppercase tracking-wider text-white">
              {facilityTitle}
            </h2>
            <span className="text-[11px] text-amber-300 font-semibold flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" /> Có thể bấm chọn nhiều sân & nhiều giờ cùng một lúc
              {isHighlightPromoActive && ' • Ưu đãi từ mục Nổi bật'}
            </span>
          </div>
        </div>

        {/* Bộ chọn ngày đặt (chặn chọn ngày đã qua) */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="date"
              min={todayStr}
              value={effectiveSelectedDate}
              onChange={(e) => {
                if (e.target.value) {
                  handleSelectDay(e.target.value);
                }
              }}
              className="bg-emerald-700/90 text-white text-xs md:text-sm font-bold px-3 py-2 rounded-xl border border-emerald-600 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Dải chọn ngày: chỉ hiển thị ngày hôm nay và các ngày kế tiếp */}
      <div className="bg-emerald-950/95 px-4 sm:px-6 py-3.5 border-b border-emerald-700/60 shadow-inner">
        {/* Strip controls */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center font-black text-xs shadow-sm">
              <CalendarIcon className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-emerald-100 flex items-center gap-2">
                CHỌN NGÀY ĐẶT SÂN THEO THỨ
              </span>
              {weekDays.length > 0 && (
                <span className="text-[11px] text-emerald-300 font-medium">
                  {weekDays.length === 1 ? (
                    <>
                      Ngày khả dụng: <strong className="text-amber-300 font-bold">{weekDays[0].displayDate}/{weekDays[0].year}</strong>
                    </>
                  ) : (
                    <>
                      Từ <strong className="text-amber-300 font-bold">{weekDays[0].displayDate}</strong> đến <strong className="text-amber-300 font-bold">{weekDays[weekDays.length - 1].displayDate}/{weekDays[weekDays.length - 1].year}</strong>
                    </>
                  )}
                </span>
              )}
            </div>
          </div>

          {/* Các nút điều hướng tuần: chỉ hiển thị Hôm nay và Tuần sau */}
          <div className="flex items-center gap-1.5 self-end sm:self-auto">
            <button
              onClick={handleToday}
              className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-700/80 hover:bg-amber-400 hover:text-slate-950 text-white border border-emerald-600 transition-all cursor-pointer active:scale-95"
            >
              Hôm nay
            </button>

            <button
              onClick={handleNextWeek}
              className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-800 hover:bg-emerald-700 text-emerald-100 hover:text-white border border-emerald-700/90 transition-colors flex items-center gap-1 cursor-pointer active:scale-95"
              title="Xem tuần sau"
            >
              <span className="hidden sm:inline">Tuần sau</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Chỉ hiển thị từ ngày hôm nay đến hết tuần hoặc toàn bộ tuần kế tiếp */}
        <div
          className={`grid gap-1.5 sm:gap-2.5 ${
            weekDays.length <= 1
              ? 'grid-cols-1 max-w-xs'
              : weekDays.length === 2
              ? 'grid-cols-2'
              : weekDays.length === 3
              ? 'grid-cols-3'
              : weekDays.length === 4
              ? 'grid-cols-2 sm:grid-cols-4'
              : weekDays.length === 5
              ? 'grid-cols-2 sm:grid-cols-5'
              : weekDays.length === 6
              ? 'grid-cols-3 sm:grid-cols-6'
              : 'grid-cols-7'
          }`}
        >
          {weekDays.map((day) => {
            const isSelected = day.isSelected;
            return (
              <button
                key={day.dateStr}
                type="button"
                onClick={() => handleSelectDay(day.dateStr)}
                className={`relative group flex flex-col items-center justify-center py-2 sm:py-2.5 px-1 rounded-2xl transition-all duration-150 cursor-pointer text-center select-none ${
                  isSelected
                    ? 'bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 text-slate-950 font-black border-2 border-white shadow-xl ring-3 ring-amber-300/50 scale-[1.03] z-10'
                    : 'bg-emerald-800/80 hover:bg-emerald-700 text-emerald-100 border border-emerald-700/70 hover:border-emerald-500 hover:text-white hover:scale-[1.01]'
                }`}
                title={`Đặt sân cho ${day.name} ngày ${day.displayDate}/${day.year}`}
              >
                {/* Day Name */}
                <span className={`text-[11px] sm:text-xs tracking-tight ${isSelected ? 'font-black text-slate-950' : 'font-semibold text-emerald-200 group-hover:text-white'}`}>
                  <span className="hidden sm:inline">{day.name}</span>
                  <span className="sm:hidden">{day.shortName}</span>
                </span>

                {/* Day Date (DD/MM) */}
                <span className={`text-xs sm:text-base mt-0.5 tracking-tight ${isSelected ? 'font-black text-slate-950' : 'font-bold text-white'}`}>
                  {day.displayDate}
                </span>

                {/* Badge if today */}
                {day.isToday && (
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-black mt-1 leading-none shadow-xs ${
                    isSelected ? 'bg-slate-950 text-amber-300' : 'bg-emerald-600 text-amber-300'
                  }`}>
                    Hôm nay
                  </span>
                )}

                {/* Selected Indicator Dot */}
                {isSelected && (
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-950 mt-1"></span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1.6 Special Campaign Notice Banner if active */}
      {(isSwinQ7 || isCocoSummer || isCompetitionCampaign) && (
        <div className="border-b border-emerald-700/80 shadow-inner">
          {isSwinQ7 && (
            <div className={`px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-xs transition-colors ${
              isWeekend 
                ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950' 
                : 'bg-slate-800 text-amber-200 border-t border-slate-700'
            }`}>
              <div className="flex items-center gap-2.5">
                <span className="text-xl">🔥</span>
                <div>
                  <div className="flex items-center gap-2">
                    <strong className="uppercase font-black tracking-wide text-sm">
                      ƯU ĐÃI SWIN PICKLEBALL QUẬN 7 (MÃ SWIN105K)
                    </strong>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                      isWeekend ? 'bg-slate-950 text-amber-300' : 'bg-amber-400 text-slate-950'
                    }`}>
                      {isWeekend ? 'ĐANG ÁP DỤNG GIẢM 30%' : 'NGÀY THƯỜNG: GIÁ CŨ'}
                    </span>
                  </div>
                    {isWeekend ? (
                      <p className="text-[11px] mt-0.5 text-slate-900 font-medium">
                        ✓ Bạn đang chọn <strong>{dayOfWeekName}</strong> (Cuối tuần): Đặt khung giờ 08:00 - 16:00 được <strong>GIẢM 30%</strong>!
                      </p>
                    ) : (
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] text-slate-300">
                          ℹ️ Bạn đang chọn {dayOfWeekName} (Ngày thường): Áp dụng giá cũ tiêu chuẩn.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const sat = weekDays.find(w => w.name === 'Thứ 7');
                            if (sat) handleSelectDay(sat.dateStr);
                          }}
                          className="px-2 py-0.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] cursor-pointer inline-flex items-center gap-1 shadow-xs transition-transform active:scale-95"
                        >
                          👉 Chọn Thứ 7 ngay (-30%)
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              <div className="flex items-center gap-2">
                <span className={`text-[11px] font-bold px-3 py-1 rounded-xl shadow-xs ${
                  isWeekend ? 'bg-slate-900 text-white' : 'bg-slate-700 text-amber-300'
                }`}>
                  Khung giờ vàng: 08:00 - 16:00 (T7 & CN)
                </span>
              </div>
            </div>
          )}

          {isCocoSummer && (
            <div className={`px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-xs transition-colors ${
              isWeekday 
                ? 'bg-gradient-to-r from-teal-500 via-emerald-500 to-cyan-500 text-white' 
                : 'bg-slate-800 text-teal-200 border-t border-slate-700'
            }`}>
              <div className="flex items-center gap-2.5">
                <span className="text-xl">☀️</span>
                <div>
                  <div className="flex items-center gap-2">
                    <strong className="uppercase font-black tracking-wide text-sm">
                      ƯU ĐÃI GIẢI NHIỆT MÙA HÈ (COCO PICKLECLUB - MÃ COCO110K)
                    </strong>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                      isWeekday ? 'bg-slate-950 text-teal-300' : 'bg-teal-400 text-slate-950'
                    }`}>
                      {isWeekday ? 'ĐANG ÁP DỤNG ĐỒNG GIÁ 110K/H' : 'CUỐI TUẦN/CHIỀU: GIÁ CŨ'}
                    </span>
                  </div>
                  {isWeekday ? (
                    <p className="text-[11px] mt-0.5 text-teal-50 font-medium">
                      ✓ Bạn đang chọn <strong>{dayOfWeekName}</strong> (Ngày trong tuần): Đặt các buổi sáng (06:00 - 12:00) giá chỉ từ <strong>110.000đ/giờ</strong>!
                    </p>
                  ) : (
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] text-slate-300">
                        ℹ️ Bạn đang chọn {dayOfWeekName} (Cuối tuần): Giá vẫn như cũ ở các giờ còn lại.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const mon = weekDays.find(w => w.name === 'Thứ 2');
                          if (mon) {
                            handleSelectDay(mon.dateStr);
                          } else {
                            // Nếu Thứ 2 tuần này đã qua -> chuyển sang Thứ 2 tuần kế tiếp
                            handleNextWeek();
                          }
                        }}
                        className="px-2 py-0.5 rounded-lg bg-teal-400 hover:bg-teal-300 text-slate-950 font-black text-[10px] cursor-pointer inline-flex items-center gap-1 shadow-xs transition-transform active:scale-95"
                      >
                        👉 Chọn Thứ 2 ngay (110k/h)
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-[11px] font-bold px-3 py-1 rounded-xl shadow-xs ${
                  isWeekday ? 'bg-slate-900 text-white' : 'bg-slate-700 text-teal-300'
                }`}>
                  Khung giờ sáng: 06:00 - 12:00 (T2 - T6)
                </span>
              </div>
            </div>
          )}

          {isCompetitionCampaign && (
            <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 text-white px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">🏆</span>
                <div>
                  <strong className="uppercase font-black tracking-wide text-sm">
                    ĐẶC QUYỀN THI ĐẤU: TẶNG NƯỚC KHOÁNG MÁT LẠNH MIỄN PHÍ
                  </strong>
                  <p className="text-[11px] text-blue-100 mt-0.5">
                    Hệ thống sẽ tự động gán ghi chú "để thi đấu" và tặng kèm 02 chai nước khoáng mát lạnh USAPA tại quầy khi bạn xác nhận đặt sân!
                  </p>
                </div>
              </div>
              <span className="bg-white text-blue-900 font-black px-3 py-1 rounded-xl text-xs shadow-xs">
                🎁 02 CHAI NƯỚC MIỄN PHÍ (0đ)
              </span>
            </div>
          )}
        </div>
      )}

      {/* 2. Legend & Notice Bar */}
      <div className="bg-emerald-850 px-5 py-3 border-b border-emerald-700/40 flex flex-wrap items-center justify-between gap-4 text-xs">
        {/* Legends */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-white border border-gray-300 shadow-xs" />
            <span className="text-slate-200 font-semibold">Trống</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-rose-600 border border-rose-700 shadow-xs" />
            <span className="text-slate-200 font-semibold">Đã đặt</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-slate-500 border border-slate-600 shadow-xs" />
            <span className="text-slate-200 font-semibold">Khoá</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-amber-400 border border-amber-500 shadow-xs flex items-center justify-center text-[10px] font-black text-slate-950">
              ✓
            </span>
            <span className="text-amber-300 font-bold">
              Đang chọn ({totalSelectedCourts} sân · {totalSelectedHours} giờ)
            </span>
          </div>
        </div>

        {/* Quick select helpers */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleQuickPreset(2)}
            className="px-2.5 py-1 rounded-lg bg-emerald-700/80 hover:bg-emerald-600 text-white font-bold text-[11px] transition-colors cursor-pointer border border-emerald-600"
          >
            + 2 Giờ liền
          </button>
          <button
            onClick={() => handleQuickPreset(3)}
            className="px-2.5 py-1 rounded-lg bg-emerald-700/80 hover:bg-emerald-600 text-white font-bold text-[11px] transition-colors cursor-pointer border border-emerald-600"
          >
            + 3 Giờ liền
          </button>
          {totalSelectedHours > 0 && (
            <button
              onClick={handleClearSelection}
              className="px-2 py-1 rounded-lg bg-rose-900/60 hover:bg-rose-800 text-rose-200 text-[11px] font-bold border border-rose-700/50 cursor-pointer"
            >
              Bỏ chọn tất cả
            </button>
          )}
          <button
            onClick={onViewPriceTable}
            className="text-amber-400 font-bold underline hover:text-amber-300 transition-colors cursor-pointer pl-1"
          >
            Xem bảng giá
          </button>
          {onOpenVouchers && (
            <button
              onClick={onOpenVouchers}
              className="px-2 py-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] rounded-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer flex items-center gap-1 shadow-xs ml-1"
              title="Xem danh sách mã giảm giá tháng 11"
            >
              <span>🎁 Săn Voucher</span>
            </button>
          )}
        </div>
      </div>

      {/* 3. Yellow Tip Banner */}
      <div className="bg-emerald-50 text-slate-800 px-5 py-2.5 text-xs font-semibold flex items-center gap-2 border-b border-emerald-100">
        <span className="text-amber-700 font-bold">Lưu ý:</span>
        <span className="text-gray-700">
          Bạn có thể <strong>bấm vào nhiều ô trắng trên nhiều sân khác nhau</strong> để đặt cùng lúc nhiều sân, nhiều giờ (06:00 - 22:00). Nếu cần đặt lịch cố định theo tháng liên hệ: <strong className="text-emerald-700">0913.315.346</strong>.
        </span>
      </div>

      {/* 4. Matrix Timeline Grid */}
      <div className="bg-emerald-50/95 text-slate-900 p-4 md:p-6 overflow-x-auto flex-1">
        <div className="min-w-[860px] select-none">
          {/* Timeline Header Row */}
          <div className="grid grid-cols-[140px_repeat(16,minmax(44px,1fr))] text-center border-b border-emerald-200/80 pb-2">
            <div className="text-left font-bold text-xs text-emerald-950 pl-2">
              Sân / Khung giờ
            </div>
            {hours.map((h) => (
              <div key={h} className="text-[11px] font-bold text-emerald-900">
                {h}
              </div>
            ))}
          </div>

          {/* Court Rows */}
          <div className="divide-y divide-emerald-200/60 mt-1">
            {courts.map((court) => {
              const courtSelectedHours = selectedSlotsByCourt[court.vkl_ma_san] || [];
              const courtSelectedCount = courtSelectedHours.length;
              const isSelectedCourt = courtSelectedCount > 0;

              return (
                <div 
                  key={court.vkl_ma_san} 
                  className={`grid grid-cols-[140px_repeat(16,minmax(44px,1fr))] items-stretch min-h-[54px] transition-colors ${
                    isSelectedCourt ? 'bg-amber-50/40' : ''
                  }`}
                >
                  {/* Court Name Col */}
                  <div className="flex flex-col justify-center pr-2 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-xs text-slate-900 leading-tight">
                        {court.vkl_ten_san}
                      </span>
                      {courtSelectedCount > 0 && (
                        <button
                          type="button"
                          onClick={() => handleClearCourt(court.vkl_ma_san)}
                          className="px-1.5 h-5 rounded-full bg-amber-500 hover:bg-rose-500 hover:text-white text-slate-950 text-[10px] font-black inline-flex items-center gap-0.5 transition-colors cursor-pointer"
                          title={`Bỏ chọn ${court.vkl_ten_san}`}
                        >
                          <span>{courtSelectedCount}h</span>
                          <X className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Hour slots */}
                  {hours.map((h) => {
                    const status = getSlotStatus(court.vkl_ma_san, h);
                    const isSelected = status.type === 'available' && courtSelectedHours.includes(h);

                    const hourRate = vklGetHourRate(effectiveSelectedDate, h, pricing);
                    const promo = getSlotPromoInfo(h, hourRate);

                    let cellBg = 'bg-white hover:bg-emerald-100/80 border border-emerald-100 cursor-pointer';
                    let cellContent = null;

                    if (isSelected) {
                      cellBg = 'bg-amber-400 border-2 border-amber-500 shadow-md ring-2 ring-amber-300/60 z-10 cursor-pointer animate-in zoom-in-95 duration-100';
                      cellContent = (
                        <div className="w-full h-full flex flex-col items-center justify-center p-0.5 text-center">
                          <CheckCircle2 className="w-4 h-4 text-slate-950" />
                          <span className="text-[9px] font-black text-slate-950 leading-none mt-0.5">
                            {h}
                          </span>
                          {promo.hasPromo && (
                            <span className="text-[8px] font-extrabold text-slate-950 bg-white/70 px-1 rounded mt-0.5 leading-none">
                              {promo.tag}
                            </span>
                          )}
                        </div>
                      );
                    } else if (status.type === 'available') {
                      if (promo.hasPromo) {
                        cellBg = isSwinQ7 
                          ? 'bg-amber-50/90 hover:bg-amber-100 border border-amber-300 cursor-pointer' 
                          : 'bg-teal-50/90 hover:bg-teal-100 border border-teal-300 cursor-pointer';
                        cellContent = (
                          <div className="w-full h-full flex flex-col items-center justify-center p-0.5 text-center leading-none">
                            <span className={`text-[8px] font-black px-1 py-0.5 rounded shadow-2xs ${
                              isSwinQ7 ? 'bg-amber-400 text-slate-950' : 'bg-teal-600 text-white'
                            }`}>
                              {promo.tag}
                            </span>
                            <span className="text-[8px] text-gray-700 font-extrabold mt-1">
                              {vklFormatCurrency(promo.price).replace('₫', '')}
                            </span>
                          </div>
                        );
                      }
                    } else if (status.type === 'booked') {
                      cellBg = 'bg-rose-600 text-white border border-rose-700 cursor-not-allowed';
                      cellContent = (
                        <div className="w-full h-full flex flex-col items-center justify-center p-0.5 text-center leading-none">
                          <span className="text-[10px] font-black">{status.label || 'Hết vé'}</span>
                          {status.badge && (
                            <span className="text-[8px] opacity-90 line-clamp-1">{status.badge}</span>
                          )}
                        </div>
                      );
                    } else if (status.type === 'event') {
                      cellBg = 'bg-purple-600 text-white border border-purple-700 cursor-not-allowed';
                      cellContent = (
                        <div className="w-full h-full flex flex-col items-center justify-center p-0.5 text-center leading-none">
                          <span className="text-[10px] font-black">Sự kiện</span>
                          {status.badge && (
                            <span className="text-[8px] opacity-90">{status.badge}</span>
                          )}
                        </div>
                      );
                    } else if (status.type === 'locked') {
                      cellBg = 'bg-slate-400 text-white border border-slate-500 cursor-not-allowed';
                      cellContent = (
                        <div className="w-full h-full flex flex-col items-center justify-center p-0.5 text-center leading-none">
                          <span className="text-[10px] font-black">{status.label || 'Khoá'}</span>
                          {status.badge && (
                            <span className="text-[8px] opacity-90 line-clamp-1">{status.badge}</span>
                          )}
                        </div>
                      );
                    }

                    return (
                      <div
                        key={h}
                        onClick={() => handleSlotClick(court.vkl_ma_san, h)}
                        className={`transition-all duration-100 min-h-[48px] relative ${cellBg}`}
                        title={`${court.vkl_ten_san} - ${h} (${status.type === 'available' ? (isSelected ? 'Đang chọn (bấm để bỏ chọn)' : 'Trống (bấm để chọn thêm giờ)') : status.label})`}
                      >
                        {cellContent}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5. Slider and Selection Summary Box */}
      <div className="bg-emerald-900/90 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-emerald-800">
        <div className="w-full md:w-1/3 flex items-center gap-3">
          <Sliders className="w-4 h-4 text-emerald-400" />
          <input
            type="range"
            min="10"
            max="100"
            value={timelineZoom}
            onChange={(e) => setTimelineZoom(Number(e.target.value))}
            className="w-full accent-emerald-400 cursor-pointer h-2 bg-emerald-800 rounded-lg appearance-none"
          />
          <span className="text-xs text-emerald-300 font-medium whitespace-nowrap">Cuộn & Zoom</span>
        </div>

        {canProceed ? (
          <div className="flex-1 flex flex-wrap items-center justify-end gap-3 bg-emerald-800/80 px-4 py-2.5 rounded-2xl border border-emerald-700 text-xs">
            <Clock className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-emerald-300 font-medium">
                Đang chọn <strong className="text-white">{totalSelectedCourts} sân</strong> ({totalSelectedHours} giờ):
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {selectedCourtEntries.map(entry => (
                  <span
                    key={entry.court.vkl_ma_san}
                    className="inline-flex items-center gap-1 bg-emerald-950/80 border border-emerald-600/80 text-amber-300 px-2 py-0.5 rounded-lg font-bold text-[11px]"
                  >
                    <strong className="text-white">{entry.court.vkl_ten_san}</strong>
                    <span>({entry.hours.join(', ')})</span>
                    <button
                      type="button"
                      onClick={() => handleClearCourt(entry.court.vkl_ma_san)}
                      className="text-emerald-300 hover:text-rose-300 cursor-pointer ml-0.5"
                      title={`Bỏ ${entry.court.vkl_ten_san}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <span className="text-slate-400 hidden sm:inline">|</span>
              <span className="text-emerald-200">
                Tổng tiền: <strong className="text-white text-sm font-black">{vklFormatCurrency(calculatedCourtTotal)}</strong>
                {hasDiscountApplied && (
                  <>
                    <span className="ml-2 text-[11px] text-slate-300 line-through opacity-80">
                      {vklFormatCurrency(calculatedOriginalTotal)}
                    </span>
                    <span className="ml-1.5 px-2 py-0.5 bg-amber-400 text-slate-950 font-black rounded text-[10px]">
                      Tiết kiệm {vklFormatCurrency(totalSavings)}
                    </span>
                  </>
                )}
                {isCompetitionCampaign && (
                  <span className="ml-2 px-2.5 py-0.5 bg-blue-500 text-white font-bold rounded-lg text-[10px] inline-flex items-center gap-1 shadow-2xs">
                    🎁 Tặng kèm 02 chai nước USAPA (0đ)
                  </span>
                )}
              </span>
            </div>
          </div>
        ) : (
          <div className="text-xs text-emerald-300 italic flex items-center gap-1.5">
            <Info className="w-4 h-4 text-emerald-400" />
            <span>Vui lòng tích chọn một hoặc nhiều ô [Trống] trên một hay nhiều sân để đặt lịch</span>
          </div>
        )}
      </div>

      {/* 6. Big Prominent Button TIẾP THEO */}
      <div className="p-4 bg-emerald-950 border-t border-emerald-900">
        <button
          onClick={handleNext}
          disabled={!canProceed}
          className={`w-full py-4 rounded-2xl font-black text-base md:text-lg uppercase tracking-wider shadow-xl transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 ${
            canProceed
              ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-500 hover:to-yellow-500 text-slate-950 scale-[1.01] hover:shadow-amber-500/25 active:scale-[0.99]'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed opacity-60'
          }`}
        >
          <span>
            {canProceed
              ? `TIẾP THEO (ĐÃ CHỌN ${totalSelectedCourts} SÂN · ${totalSelectedHours} GIỜ - ${vklFormatCurrency(calculatedCourtTotal)}${hasDiscountApplied ? ' - ĐÃ ÁP DỤNG ƯU ĐÃI' : ''})`
              : 'VUI LÒNG TÍCH CHỌN GIỜ ĐẶT SÂN'}
          </span>
          {canProceed && <span>→</span>}
        </button>
      </div>
    </div>
  );
};
