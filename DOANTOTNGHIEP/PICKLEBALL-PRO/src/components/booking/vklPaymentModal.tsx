import React, { useState, useEffect } from 'react';
import {
  QrCode,
  Coins,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Calendar,
  MapPin,
  Sparkles,
  Receipt,
  User,
  Phone,
  Copy,
  Check,
  Gift,
  Tag,
  ChevronDown,
  Plus,
  X
} from 'lucide-react';
import { VklModal } from '../common/vklModal';
import { VklButton } from '../common/vklButton';
import { PaymentMethod, VklBookingSlotItem } from '../../types/vkltypes';
import {
  vklFormatCurrency,
  vklGenerateVietQrUrl,
  vklCalculateSlotPricing,
  vklFormatPeriodLabel,
  vklFormatServiceUnit,
  vklGetHourRate
} from '../../utils/vklhelpers';
import { useVklAuth } from '../../contexts/vklAuthContext';
import { useVklBooking } from '../../contexts/vklBookingContext';
import { VKL_VIP_PACKAGES } from '../../data/vklinitialData';
import { vklApi } from '../../services/vklapi';
import {
  VklSavedVoucherEntry,
  vklCalculateVoucherDiscount,
  vklGetSavedVoucherEntries,
  vklGetVoucherMeta,
  vklIsVoucherUsed,
  vklIsSavedVoucherExpired
} from '../../data/vklMonthlyVouchers';

interface VklPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookingData: {
    courtId: number;
    courtName: string;
    date: string;
    startTime: string;
    endTime: string;
    pricePerHour: number;
    selectedHours?: string[];
    totalHours?: number;
    promoCode?: string;
    note?: string;
    isCompetition?: boolean;
    gift?: string;
    existingBookingId?: number;
    existingBookingCode?: string;
    existingPayableAmount?: number;
    items?: VklBookingSlotItem[];
  } | null;
  onSuccess: (bookingOrBookings: any) => void;
}

export const VklPaymentModal: React.FC<VklPaymentModalProps> = ({
  isOpen,
  onClose,
  bookingData,
  onSuccess
}) => {
  const { currentUser } = useVklAuth();
  const { courts, bookings, pricing } = useVklBooking();
  const [customerName, setCustomerName] = useState(currentUser?.vkl_ho_ten || '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.vkl_so_dien_thoai || '');
  const [note, setNote] = useState('');
  const [isCompetition, setIsCompetition] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState<{
    code: string;
    percent: number;
    basePercent?: number;
    vipBonus?: number;
    badge?: string;
    message?: string;
    specialPricePerHour?: number;
    fixedDiscountAmount?: number;
    gift?: string;
    isSpecialRateApplied?: boolean;
  } | null>(null);
  const activeUserId = currentUser?.vkl_ma_nguoi_dung ?? null;
  const [promoError, setPromoError] = useState('');
  const [showVoucherPicker, setShowVoucherPicker] = useState(false);
  const [savedVoucherEntries, setSavedVoucherEntries] = useState<VklSavedVoucherEntry[]>(() =>
    vklGetSavedVoucherEntries(activeUserId)
  );

  // 2 Phương thức thanh toán chuẩn DB: vietqr | cash
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('vietqr');

  // Dịch vụ kèm (lọc active từ bảng vkl_dich_vu)
  const availableServices = vklApi.getServices().filter(s => s.vkl_trang_thai === 'active');
  const [selectedServices, setSelectedServices] = useState<Record<number, number>>({});

  // Cấu hình hệ thống (VietQR, địa chỉ)
  const [settings, setSettings] = useState(() => vklApi.getSettings());

  useEffect(() => {
    const handleSettingsUpdate = () => setSettings(vklApi.getSettings());
    const handleWalletUpdate = () => setSavedVoucherEntries(vklGetSavedVoucherEntries(activeUserId));
    window.addEventListener('picklepro_settings_updated', handleSettingsUpdate);
    window.addEventListener('vkl_voucher_wallet_updated', handleWalletUpdate);
    return () => {
      window.removeEventListener('picklepro_settings_updated', handleSettingsUpdate);
      window.removeEventListener('vkl_voucher_wallet_updated', handleWalletUpdate);
    };
  }, [activeUserId]);

  // Danh sách sân + khung giờ trong đơn (hỗ trợ đặt nhiều sân cùng lúc)
  const [bookingItems, setBookingItems] = useState<VklBookingSlotItem[]>([]);
  const [showAddCourtsPicker, setShowAddCourtsPicker] = useState(false);

  // Trạng thái đang chuyển khoản hay xác nhận
  const [copiedMemo, setCopiedMemo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFormError('');
      setShowAddCourtsPicker(false);
      setSavedVoucherEntries(vklGetSavedVoucherEntries(activeUserId));
      if (bookingData) {
        if (bookingData.items && bookingData.items.length > 0) {
          setBookingItems(bookingData.items);
        } else {
          const fallbackCalc = vklCalculateSlotPricing(bookingData.date, bookingData.startTime, bookingData.endTime, pricing);
          setBookingItems([
            {
              courtId: bookingData.courtId,
              courtName: bookingData.courtName,
              startTime: bookingData.startTime,
              endTime: bookingData.endTime,
              selectedHours: bookingData.selectedHours,
              totalHours: bookingData.totalHours || fallbackCalc.totalHours || 1,
              pricePerHour: bookingData.pricePerHour || fallbackCalc.averageRate || 70000
            }
          ]);
        }
      }
      if (currentUser) {
        setCustomerName(currentUser.vkl_ho_ten);
        setCustomerPhone(currentUser.vkl_so_dien_thoai);
      } else {
        setCustomerName('');
        setCustomerPhone('');
      }

      if (bookingData?.note) {
        setNote(bookingData.note);
      } else {
        setNote('');
      }

      const compInitial = Boolean(
        bookingData?.isCompetition ||
        (bookingData?.note && (bookingData.note.toLowerCase().includes('thi đấu') || bookingData.note.toLowerCase().includes('thi dau')))
      );
      setIsCompetition(compInitial);

      if (
        bookingData?.promoCode &&
        !vklIsVoucherUsed(bookingData.promoCode, activeUserId) &&
        !vklIsSavedVoucherExpired(bookingData.promoCode, activeUserId)
      ) {
        setPromoCode(bookingData.promoCode);
        handleApplyPromo(bookingData.promoCode);
      } else {
        setPromoCode('');
        setPromoApplied(null);
      }
    }
  }, [isOpen, currentUser, bookingData]);

  if (!bookingData) return null;

  const isExistingPayment = Boolean(bookingData.existingBookingId);
  const activeItems: VklBookingSlotItem[] = bookingItems.length > 0
    ? bookingItems
    : [{
        courtId: bookingData.courtId,
        courtName: bookingData.courtName,
        startTime: bookingData.startTime,
        endTime: bookingData.endTime,
        selectedHours: bookingData.selectedHours,
        totalHours: bookingData.totalHours || 1,
        pricePerHour: bookingData.pricePerHour || 70000
      }];

  const uniqueCourtsCount = new Set(activeItems.map(it => it.courtId)).size;
  const primaryItem = activeItems[0];

  // Tính chi tiết từng mục sân + tổng tiền động từ bảng vkl_bang_gia
  const itemDetails = activeItems.map(it => {
    const calc = vklCalculateSlotPricing(bookingData.date, it.startTime, it.endTime, pricing);
    const hoursCount = it.selectedHours && it.selectedHours.length > 0
      ? it.selectedHours.length
      : (it.totalHours || calc.totalHours || 1);
    const subtotal = it.selectedHours && it.selectedHours.length > 0
      ? it.selectedHours.reduce((s, h) => s + vklGetHourRate(bookingData.date, h, pricing), 0)
      : (calc.totalAmount || it.pricePerHour * hoursCount);
    return {
      item: it,
      calc,
      hoursCount,
      subtotal
    };
  });

  const slotPricing = itemDetails[0].calc;
  const duration = itemDetails.reduce((s, d) => s + d.hoursCount, 0);
  const courtSubtotal = itemDetails.reduce((s, d) => s + d.subtotal, 0);
  const effectiveHourlyAvg = duration > 0 ? Math.round(courtSubtotal / duration) : (bookingData.pricePerHour || 70000);

  const summaryCourtTitle = uniqueCourtsCount > 1
    ? `${uniqueCourtsCount} sân (${Array.from(new Set(activeItems.map(it => it.courtName))).join(', ')})`
    : primaryItem.courtName;

  // Giảm giá đặc quyền VIP
  const userVipPkg = currentUser?.vkl_vip_tier
    ? VKL_VIP_PACKAGES.find(p => p.id === currentUser.vkl_vip_tier)
    : null;
  const vipDiscountPercent = userVipPkg?.discountCourtPercent || 0;

  // Kiểm tra giá ưu đãi đặc biệt của mã COCO110K
  const isCocoPromo = promoApplied?.code === 'COCO110K' && promoApplied?.isSpecialRateApplied;
  let customPromoDiscount = 0;
  if (isCocoPromo && promoApplied?.specialPricePerHour) {
    const targetTotal = Math.min(courtSubtotal, promoApplied.specialPricePerHour * duration);
    customPromoDiscount = Math.max(0, courtSubtotal - targetTotal);
  }

  const vipDiscountAmount = Math.round((courtSubtotal * vipDiscountPercent) / 100);
  let promoDiscountAmount = 0;
  if (promoApplied) {
    if (promoApplied.fixedDiscountAmount && promoApplied.fixedDiscountAmount > 0) {
      promoDiscountAmount = promoApplied.fixedDiscountAmount + Math.round((courtSubtotal * (promoApplied.vipBonus || 0)) / 100);
    } else if (isCocoPromo) {
      promoDiscountAmount = customPromoDiscount + Math.round((courtSubtotal * (promoApplied.vipBonus || 0)) / 100);
    } else {
      promoDiscountAmount = Math.round((courtSubtotal * (promoApplied.percent || 0)) / 100);
    }
  }

  const discountAmount = Math.min(courtSubtotal, vipDiscountAmount + promoDiscountAmount);

  // Tổng tiền dịch vụ & thuê dụng cụ đi kèm
  const serviceSubtotal = Object.entries(selectedServices).reduce((sum, [idStr, qty]) => {
    const s = availableServices.find(srv => srv.vkl_ma_dich_vu === Number(idStr));
    return sum + (s ? s.vkl_don_gia * qty : 0);
  }, 0);

  const grandTotal = isExistingPayment && typeof bookingData.existingPayableAmount === 'number'
    ? bookingData.existingPayableAmount
    : Math.max(0, courtSubtotal - discountAmount + serviceSubtotal);

  // Sinh mã memo chuyển khoản tạm thời
  const transferMemo = bookingData.existingBookingCode
    ? bookingData.existingBookingCode.replace(/[^A-Z0-9]/gi, '')
    : `PP${bookingData.date.replace(/-/g, '').slice(4)}${uniqueCourtsCount > 1 ? `${uniqueCourtsCount}S` : primaryItem.courtId}${customerPhone.slice(-4) || '7890'}`;

  const vietQrUrl = vklGenerateVietQrUrl({
    bankCode: settings.bankCode || 'MB',
    accountNumber: settings.bankAccount || '0900000000',
    accountName: settings.accountOwner || 'PICKLEPRO SAN BAI',
    amount: grandTotal,
    memo: transferMemo
  });

  // Kiểm tra sân có trống ở khung giờ chính để cho phép thêm/bớt sân đặt cùng lúc
  const checkCourtAvailabilityForSlot = (courtId: number, startHHMM: string, endHHMM: string) => {
    const court = courts.find(c => c.vkl_ma_san === courtId);
    if (!court || court.vkl_trang_thai !== 'available') return { available: false, reason: 'Bảo trì' };
    const isBooked = bookings.some(b => {
      if (b.vkl_ma_san !== courtId || b.vkl_ngay_dat !== bookingData.date) return false;
      if (!['pending', 'confirmed'].includes(b.vkl_trang_thai)) return false;
      return !(endHHMM <= b.vkl_gio_bat_dau.slice(0, 5) || startHHMM >= b.vkl_gio_ket_thuc.slice(0, 5));
    });
    if (isBooked) return { available: false, reason: 'Đã đặt' };
    const maint = vklApi.isSlotInMaintenance(courtId, bookingData.date, startHHMM, endHHMM);
    if (maint) return { available: false, reason: 'Bảo trì' };
    return { available: true, reason: 'Trống' };
  };

  const handleToggleExtraCourt = (courtId: number) => {
    const exists = activeItems.some(it => it.courtId === courtId);
    if (exists) {
      if (activeItems.length <= 1) return;
      const next = activeItems.filter(it => it.courtId !== courtId);
      if (next.length > 0) setBookingItems(next);
      return;
    }

    const court = courts.find(c => c.vkl_ma_san === courtId);
    if (!court) return;
    const avail = checkCourtAvailabilityForSlot(courtId, primaryItem.startTime, primaryItem.endTime);
    if (!avail.available) return;

    setBookingItems([
      ...activeItems,
      {
        courtId: court.vkl_ma_san,
        courtName: court.vkl_ten_san,
        startTime: primaryItem.startTime,
        endTime: primaryItem.endTime,
        selectedHours: primaryItem.selectedHours,
        totalHours: primaryItem.totalHours,
        pricePerHour: slotPricing.averageRate || primaryItem.pricePerHour
      }
    ]);
  };

  const handleRemoveBookingItem = (idxToRemove: number) => {
    if (activeItems.length <= 1) return;
    setBookingItems(activeItems.filter((_, idx) => idx !== idxToRemove));
  };

  const handleApplyPromo = (overrideCode?: string) => {
    setPromoError('');
    const code = (overrideCode || promoCode).trim().toUpperCase();
    if (!code) {
      setPromoError('Vui lòng nhập mã ưu đãi trước khi bấm áp dụng');
      return;
    }
    if (vklIsVoucherUsed(code, activeUserId)) {
      setPromoApplied(null);
      setPromoError(`Voucher [${code}] đã được sử dụng và đã hết lượt!`);
      return;
    }
    if (vklIsSavedVoucherExpired(code, activeUserId)) {
      setPromoApplied(null);
      setPromoError(`Voucher [${code}] đã hết hạn sử dụng (hạn 1 tháng kể từ ngày lưu)!`);
      return;
    }
    const calc = vklCalculateVoucherDiscount(code, currentUser?.vkl_vip_tier, {
      date: bookingData.date,
      startTime: primaryItem.startTime,
      endTime: primaryItem.endTime,
      pricePerHour: effectiveHourlyAvg,
      totalHours: duration,
      userId: activeUserId
    });
    if (calc) {
      setPromoCode(calc.code);
      setPromoApplied({
        code: calc.code,
        percent: calc.basePercent + calc.vipBonusPercent,
        basePercent: calc.basePercent,
        vipBonus: calc.vipBonusPercent,
        badge: calc.vipBadge,
        message: calc.message,
        specialPricePerHour: calc.specialPricePerHour,
        fixedDiscountAmount: calc.fixedDiscountAmount,
        isSpecialRateApplied: calc.isSpecialRateApplied,
        gift: calc.gift
      });
      setShowVoucherPicker(false);
    }
  };

  const handleServiceQtyChange = (serviceId: number, delta: number) => {
    setSelectedServices(prev => {
      const current = prev[serviceId] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[serviceId];
        return copy;
      }
      return { ...prev, [serviceId]: next };
    });
  };

  const handleConfirmBooking = async () => {
    setFormError('');

    if (isExistingPayment && bookingData.existingBookingId) {
      setLoading(true);
      vklApi.updatePaymentStatus(bookingData.existingBookingId, 'paid', paymentMethod);
      const updated = vklApi.getBookingById(bookingData.existingBookingId);
      setLoading(false);
      onSuccess(updated || { vkl_ma_lich_dat: bookingData.existingBookingId });
      return;
    }

    if (!customerName.trim() || !customerPhone.trim()) {
      setFormError('Vui lòng nhập họ tên và số điện thoại liên hệ!');
      return;
    }

    setLoading(true);
    try {
      const servicesArray = Object.entries(selectedServices).map(([idStr, qty]) => ({
        id: Number(idStr),
        qty
      }));

      const hasCompetition = Boolean(
        isCompetition ||
        (note && (note.toLowerCase().includes('thi đấu') || note.toLowerCase().includes('thi dau')))
      );

      const freeWaterGift = hasCompetition
        ? 'Tặng kèm 02 chai nước khoáng mát lạnh miễn phí (Mục đích thi đấu)'
        : undefined;

      const finalNote = hasCompetition && !note.toLowerCase().includes('thi đấu') && !note.toLowerCase().includes('thi dau')
        ? (note ? `${note} (Mục đích: Để thi đấu)` : 'Đặt sân để thi đấu thể thao')
        : note;

      if (activeItems.length === 1) {
        const only = activeItems[0];
        const res = vklApi.createBooking({
          courtId: only.courtId,
          userId: currentUser?.vkl_ma_nguoi_dung || null,
          date: bookingData.date,
          startTime: only.startTime,
          endTime: only.endTime,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          targetGroup: hasCompetition ? 'Thi đấu / Giao lưu' : 'Cá nhân / Nhóm',
          note: finalNote.trim(),
          services: servicesArray,
          paymentMethod,
          promoCode: promoApplied?.code,
          gift: freeWaterGift,
          totalHours: only.totalHours,
          selectedHours: only.selectedHours
        });

        // Nếu chọn thanh toán trực tuyến VietQR, đánh dấu trạng thái đã thanh toán ngay
        if (paymentMethod === 'vietqr' || paymentMethod === 'online' || paymentMethod === 'bank_transfer') {
          vklApi.updatePaymentStatus(res.booking.vkl_ma_lich_dat, 'paid', 'vietqr');
          res.booking.vkl_trang_thai_thanh_toan = 'paid';
        }

        setLoading(false);
        setSavedVoucherEntries(vklGetSavedVoucherEntries(activeUserId));
        setPromoApplied(null);
        setPromoCode('');
        onSuccess(res.booking);
      } else {
        const res = vklApi.createMultipleBookings({
          items: activeItems.map(it => ({
            courtId: it.courtId,
            startTime: it.startTime,
            endTime: it.endTime,
            selectedHours: it.selectedHours,
            totalHours: it.totalHours
          })),
          userId: currentUser?.vkl_ma_nguoi_dung || null,
          date: bookingData.date,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          targetGroup: hasCompetition ? 'Thi đấu / Giao lưu' : 'Cá nhân / Nhóm',
          note: finalNote.trim(),
          services: servicesArray,
          paymentMethod,
          promoCode: promoApplied?.code,
          gift: freeWaterGift
        });

        if (paymentMethod === 'vietqr' || paymentMethod === 'online' || paymentMethod === 'bank_transfer') {
          res.bookings.forEach(b => {
            vklApi.updatePaymentStatus(b.vkl_ma_lich_dat, 'paid', 'vietqr');
            b.vkl_trang_thai_thanh_toan = 'paid';
          });
        }

        setLoading(false);
        setSavedVoucherEntries(vklGetSavedVoucherEntries(activeUserId));
        setPromoApplied(null);
        setPromoCode('');
        onSuccess(res.bookings);
      }
    } catch (error: any) {
      setLoading(false);
      setFormError(error.message || 'Lỗi khi đặt sân');
    }
  };

  const handleCopyMemo = () => {
    navigator.clipboard.writeText(transferMemo);
    setCopiedMemo(true);
    setTimeout(() => setCopiedMemo(false), 2000);
  };

  return (
    <VklModal
      isOpen={isOpen}
      onClose={onClose}
      title="XÁC NHẬN ĐẶT SÂN & THANH TOÁN"
      subtitle={`${summaryCourtTitle} • Ngày ${bookingData.date} • Tổng ${duration} giờ`}
      maxWidth="2xl"
    >
      <div className="space-y-6">
        {/* Court & Time Summary Card */}
        <div className="bg-gradient-to-r from-emerald-800 to-teal-900 text-white rounded-2xl p-4.5 shadow-md space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1 flex-1 min-w-[220px]">
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase tracking-wider font-bold text-emerald-300">
                  Thông tin lịch đặt sân
                </span>
                {activeItems.length > 1 && (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                    Đặt {uniqueCourtsCount} sân ({activeItems.length} khung giờ)
                  </span>
                )}
              </div>
              <h4 className="text-lg font-black text-white">{summaryCourtTitle}</h4>
              <div className="flex flex-wrap items-center gap-3 text-xs text-emerald-100">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-amber-400" /> {bookingData.date}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-amber-400" /> Tổng {duration} giờ
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" /> {settings.address}
                </span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-emerald-200 block">
                {slotPricing.dayType === 'weekend' ? 'Giá cuối tuần TB' : 'Giá ngày thường TB'}
              </span>
              <span className="text-xl font-black text-amber-300">
                {vklFormatCurrency(effectiveHourlyAvg)}<span className="text-xs font-normal">/h</span>
              </span>
            </div>
          </div>

          {/* Danh sách từng sân / khung giờ đã chọn */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {itemDetails.map((d, idx) => (
              <div
                key={`${d.item.courtId}-${d.item.startTime}-${idx}`}
                className="flex items-center justify-between gap-2 bg-emerald-950/55 border border-emerald-700/70 rounded-xl px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <strong className="text-white block truncate">{d.item.courtName}</strong>
                  <span className="text-[11px] text-amber-300 font-semibold">
                    {d.item.startTime} - {d.item.endTime} ({d.hoursCount}h)
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-black text-emerald-200">{vklFormatCurrency(d.subtotal)}</span>
                  {!isExistingPayment && activeItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveBookingItem(idx)}
                      className="p-1 rounded-lg bg-emerald-900 hover:bg-rose-600 text-emerald-300 hover:text-white transition-colors cursor-pointer"
                      title={`Bỏ ${d.item.courtName}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Cho phép thêm/bớt các sân khác cùng khung giờ ngay trong modal */}
          {!isExistingPayment && (
            <div className="pt-1 border-t border-emerald-700/50">
              <button
                type="button"
                onClick={() => setShowAddCourtsPicker(!showAddCourtsPicker)}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {showAddCourtsPicker
                    ? 'Thu gọn danh sách thêm sân'
                    : `Thêm / bớt sân khác cùng giờ (${primaryItem.startTime} - ${primaryItem.endTime})`}
                </span>
              </button>

              {showAddCourtsPicker && (
                <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5 bg-emerald-950/70 p-2.5 rounded-xl border border-emerald-700/70">
                  {courts.map(c => {
                    const isIncluded = activeItems.some(it => it.courtId === c.vkl_ma_san);
                    const avail = checkCourtAvailabilityForSlot(c.vkl_ma_san, primaryItem.startTime, primaryItem.endTime);
                    const disabled = !isIncluded && !avail.available;
                    const cannotRemoveLast = isIncluded && activeItems.length <= 1;

                    return (
                      <button
                        key={c.vkl_ma_san}
                        type="button"
                        disabled={disabled || cannotRemoveLast}
                        onClick={() => handleToggleExtraCourt(c.vkl_ma_san)}
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border text-left transition-all cursor-pointer ${
                          isIncluded
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : disabled
                            ? 'bg-slate-800/60 text-slate-500 border-slate-700 cursor-not-allowed'
                            : 'bg-emerald-900/70 text-emerald-100 border-emerald-700 hover:bg-emerald-800'
                        }`}
                      >
                        <span className="block truncate">{c.vkl_ten_san}</span>
                        <span className="text-[9px] opacity-80 block">
                          {isIncluded ? '✓ Đang chọn' : avail.available ? '+ Thêm sân' : avail.reason}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {isExistingPayment && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-900 font-semibold flex items-center justify-between">
            <span>Đang thanh toán cho đơn đặt sân <strong className="font-mono">{bookingData.existingBookingCode}</strong></span>
            <strong className="text-emerald-800 text-sm">{vklFormatCurrency(grandTotal)}</strong>
          </div>
        )}

        {/* Customer Info Input */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50/70 p-4 rounded-2xl border border-gray-100">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-emerald-600" /> Họ và tên người đặt *
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="w-full text-sm bg-white border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-emerald-600" /> Số điện thoại liên hệ *
            </label>
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="0912345678"
              className="w-full text-sm bg-white border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <div className="sm:col-span-2 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <label className="block text-xs font-bold text-gray-700">
                Ghi chú thêm (dụng cụ, số người chơi, yêu cầu...)
              </label>
              <span className="text-[11px] text-emerald-700 font-semibold">
                Mẹo: Ghi chú "để thi đấu" nhận quà tặng nước miễn phí
              </span>
            </div>

            <div className="relative">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ví dụ: Đặt sân để thi đấu / giao lưu với đội bạn..."
                className="w-full text-sm bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 font-medium"
              />
            </div>

            {/* Quick Competition Purpose Checkbox & Chips */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800 bg-white px-3 py-1.5 rounded-xl border border-gray-200 hover:border-emerald-300 transition-colors shadow-2xs">
                <input
                  type="checkbox"
                  checked={isCompetition || note.toLowerCase().includes('thi đấu') || note.toLowerCase().includes('thi dau')}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setIsCompetition(checked);
                    if (checked && !note.toLowerCase().includes('thi đấu') && !note.toLowerCase().includes('thi dau')) {
                      setNote(note ? `${note} (để thi đấu)` : 'Đặt sân để thi đấu');
                    }
                  }}
                  className="w-4 h-4 text-emerald-600 rounded accent-emerald-600 cursor-pointer"
                />
                <span>Mục đích: Đặt sân để thi đấu</span>
                <span className="px-1.5 py-0.2 rounded-full bg-cyan-100 text-cyan-800 font-black text-[10px]">
                  TẶNG NƯỚC
                </span>
              </label>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsCompetition(true);
                    if (!note.toLowerCase().includes('thi đấu')) {
                      setNote(note ? `${note} (để thi đấu)` : 'Đặt sân để thi đấu');
                    }
                  }}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 cursor-pointer transition-colors"
                >
                  + Ghi chú "để thi đấu"
                </button>
              </div>
            </div>

            {/* Glowing Gift Notification when Competition detected */}
            {(isCompetition || note.toLowerCase().includes('thi đấu') || note.toLowerCase().includes('thi dau')) && (
              <div className="p-3 bg-gradient-to-r from-cyan-50 via-sky-50 to-emerald-50 border border-cyan-300 rounded-2xl flex items-center justify-between text-xs animate-in fade-in duration-200">
                <div className="flex items-center gap-2.5">
                  <span className="p-1.5 rounded-xl bg-cyan-600 text-white font-bold text-xs shadow-xs">
                    🎁 QUÀ TẶNG
                  </span>
                  <div>
                    <span className="font-black text-cyan-950 block">
                      TẶNG NƯỚC KHOÁNG THỂ THAO MÁT LẠNH MIỄN PHÍ!
                    </span>
                    <span className="text-[11px] text-cyan-800">
                      Đã kích hoạt ưu đãi quà tặng dành cho đơn đặt sân có mục đích thi đấu.
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-cyan-200 font-black text-emerald-700 text-xs shadow-xs">
                  0đ Miễn phí
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Services & Equipments Add-on (ẩn khi thanh toán đơn có sẵn) */}
        {!isExistingPayment && (
        <div>
          <h5 className="text-xs font-bold uppercase tracking-wider text-gray-700 mb-2.5 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            Dịch vụ & Dụng cụ thuê thêm tại sân ({availableServices.length} dịch vụ)
          </h5>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
            {availableServices.map((srv) => {
              const qty = selectedServices[srv.vkl_ma_dich_vu] || 0;
              return (
                <div
                  key={srv.vkl_ma_dich_vu}
                  className="flex items-center justify-between p-3 rounded-xl border border-gray-200 bg-white hover:border-emerald-200 transition-colors"
                >
                  <div className="pr-2">
                    <p className="text-xs font-bold text-gray-800">{srv.vkl_ten_dich_vu}</p>
                    <p className="text-[11px] text-emerald-700 font-semibold">
                      {vklFormatCurrency(srv.vkl_don_gia)} / {vklFormatServiceUnit(srv.vkl_don_vi)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={qty <= 0}
                      onClick={() => handleServiceQtyChange(srv.vkl_ma_dich_vu, -1)}
                      className="w-6 h-6 rounded-md bg-gray-100 text-gray-700 font-bold flex items-center justify-center hover:bg-gray-200 disabled:opacity-40 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="text-xs font-bold w-4 text-center">{qty}</span>
                    <button
                      type="button"
                      onClick={() => handleServiceQtyChange(srv.vkl_ma_dich_vu, 1)}
                      className="w-6 h-6 rounded-md bg-emerald-600 text-white font-bold flex items-center justify-center hover:bg-emerald-700 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        )}

        {/* Promo code & VIP Discount */}
        <div className="p-3.5 bg-amber-50/70 rounded-2xl border border-amber-200/80 space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-black text-amber-950 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-amber-600" />
              Mã giảm giá & Đặc quyền VIP
            </label>

            {/* Button mở ví voucher đã săn */}
            <button
              type="button"
              onClick={() => setShowVoucherPicker(!showVoucherPicker)}
              className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-emerald-200 shadow-xs cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5 text-amber-500" />
              <span>Ví voucher ({savedVoucherEntries.length} mã)</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${showVoucherPicker ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* User VIP Badge */}
          {userVipPkg ? (
            <div className="flex items-center justify-between text-xs text-amber-900 font-medium bg-amber-100/60 p-2 rounded-xl">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                Đặc quyền VIP ({userVipPkg.badge}):
              </span>
              <strong className="text-emerald-700 font-bold">Giảm {userVipPkg.discountCourtPercent}% giá sân</strong>
            </div>
          ) : (
            <div className="text-[11px] text-amber-800 italic">
              Mẹo: Mọi mã giảm giá bạn nhập đều có hiệu lực. Nâng cấp VIP để nhận giảm thêm tới 40%!
            </div>
          )}

          {/* Quick Saved Voucher Picker Dropdown */}
          {showVoucherPicker && (
            <div className="p-3 bg-white rounded-2xl border border-amber-300 shadow-lg space-y-2 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-gray-100 pb-1.5">
                <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-emerald-600" />
                  Mã ưu đãi đã lưu (hạn 1 tháng):
                </span>
                <span className="text-[10px] text-gray-500">Bấm áp dụng ngay</span>
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                {savedVoucherEntries.length === 0 ? (
                  <p className="text-[11px] text-gray-500 text-center py-3">
                    Bạn đã dùng hết voucher trong ví hoặc chưa thu thập mã mới.
                  </p>
                ) : savedVoucherEntries.map((entry) => {
                  const code = entry.code;
                  const meta = vklGetVoucherMeta(code);
                  return (
                    <div
                      key={code}
                      className="flex items-center justify-between p-2 rounded-xl bg-gray-50 hover:bg-emerald-50/60 border border-gray-200 transition-colors text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <code className="font-black text-emerald-800 bg-white px-2 py-0.5 rounded border border-gray-200">
                            {code}
                          </code>
                          <span className="font-bold text-amber-600">
                            {meta
                              ? (meta.isFixed && meta.fixedAmount
                                ? `-${vklFormatCurrency(meta.fixedAmount)}`
                                : `-${meta.discountPercent}%`)
                              : 'Mã hợp lệ'}
                          </span>
                        </div>
                        <span className="text-[10px] text-gray-500 block mt-0.5">
                          {meta ? `${meta.title} • ` : ''}HSD: {entry.validUntilStr}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleApplyPromo(code)}
                        className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] rounded-lg cursor-pointer"
                      >
                        Áp dụng
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              placeholder="Nhập mã ưu đãi (VD: PICKLE10, NEWUSER50K, WEEKEND20...)"
              className="flex-1 text-xs bg-white border border-amber-200 rounded-xl px-3 py-2 outline-none uppercase font-bold text-gray-800"
            />
            <button
              type="button"
              onClick={() => handleApplyPromo()}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-900 text-xs font-black rounded-xl transition-colors cursor-pointer shadow-sm active:scale-95"
            >
              Áp dụng
            </button>
          </div>

          {promoApplied && (
            <div className="p-2.5 rounded-xl bg-emerald-100/80 border border-emerald-300 text-xs text-emerald-900 font-semibold space-y-1">
              <div className="flex items-center justify-between font-black text-emerald-900">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Mã [{promoApplied.code}] có hiệu lực! (Sẽ hết sau khi đặt sân)
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-emerald-700 font-black">
                    {promoApplied.fixedDiscountAmount
                      ? `-${vklFormatCurrency(promoApplied.fixedDiscountAmount)}`
                      : `-${promoApplied.percent}%`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPromoApplied(null);
                      setPromoCode('');
                      setPromoError('');
                    }}
                    className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Bỏ mã
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-emerald-800">
                {promoApplied.message || `Đã chiết khấu ${promoApplied.percent}% theo đặc quyền VIP`}
              </p>
            </div>
          )}

          {promoError && <p className="text-xs text-rose-600 font-semibold">{promoError}</p>}
        </div>

        {/* 2 PHƯƠNG THỨC THANH TOÁN THEO YÊU CẦU */}
        <div>
          <h5 className="text-xs font-bold uppercase tracking-wider text-gray-700 mb-2.5 flex items-center gap-1.5">
            <Receipt className="w-4 h-4 text-emerald-600" />
            Chọn phương thức thanh toán
          </h5>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* 1. Trực tuyến VietQR */}
            <div
              onClick={() => setPaymentMethod('vietqr')}
              className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                paymentMethod === 'vietqr'
                  ? 'border-emerald-600 bg-emerald-50/50 shadow-sm'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className={`p-2 rounded-xl shrink-0 ${paymentMethod === 'vietqr' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h6 className="text-xs font-bold text-gray-900">1. Thanh toán trực tuyến (VietQR)</h6>
                  <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">
                    Khuyên dùng
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                  Quét mã VietQR chuyển khoản tự động. Xác nhận ngay tức thì, đảm bảo giữ sân 100%.
                </p>
              </div>
            </div>

            {/* 2. Trực tiếp tại sân */}
            <div
              onClick={() => setPaymentMethod('cash')}
              className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                paymentMethod === 'cash'
                  ? 'border-emerald-600 bg-emerald-50/50 shadow-sm'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className={`p-2 rounded-xl shrink-0 ${paymentMethod === 'cash' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <h6 className="text-xs font-bold text-gray-900">2. Trực tiếp tại sân sau khi chơi</h6>
                <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                  Thanh toán bằng tiền mặt hoặc quét mã tại quầy lễ tân sau khi kết thúc giờ tập luyện.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Chi tiết thanh toán trực tuyến VietQR nếu chọn 'vietqr' */}
        {paymentMethod === 'vietqr' && (
          <div className="bg-slate-900 text-white p-5 rounded-2xl space-y-4 border border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                  <QrCode className="w-4 h-4" /> Mã VietQR thanh toán tự động
                </span>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Mở App Ngân hàng bất kỳ (MB, Vietcombank, Techcombank, MoMo...) để quét
                </p>
              </div>
              <span className="text-base font-black text-amber-400">
                {vklFormatCurrency(grandTotal)}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6 pt-1">
              <div className="bg-white p-3 rounded-2xl shadow-lg shrink-0">
                <img
                  src={vietQrUrl}
                  alt="Mã VietQR"
                  className="w-44 h-44 object-contain"
                />
                <p className="text-[10px] text-center font-bold text-slate-700 mt-1">
                  Quét mã qua app ngân hàng
                </p>
              </div>

              <div className="flex-1 space-y-2.5 text-xs">
                <div className="flex justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-slate-400">Ngân hàng:</span>
                  <span className="font-bold text-white">{settings.bankName}</span>
                </div>
                <div className="flex justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-slate-400">Số tài khoản:</span>
                  <span className="font-bold text-emerald-400 text-sm tracking-wider">{settings.bankAccount}</span>
                </div>
                <div className="flex justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-slate-400">Chủ tài khoản:</span>
                  <span className="font-bold text-white uppercase">{settings.accountOwner}</span>
                </div>
                <div className="flex justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-slate-400">Số tiền:</span>
                  <span className="font-bold text-amber-400 text-sm">{vklFormatCurrency(grandTotal)}</span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Nội dung chuyển khoản:</span>
                    <strong className="text-amber-300 font-mono text-sm tracking-wide">{transferMemo}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyMemo}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    {copiedMemo ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedMemo ? 'Đã chép' : 'Sao chép'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Pricing Calculation Summary */}
        <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-2 text-xs">
          {!isExistingPayment ? (
            <>
              <div className="flex justify-between text-gray-600">
                <span>Tiền thuê sân ({uniqueCourtsCount > 1 ? `${uniqueCourtsCount} sân · ` : ''}{duration} giờ):</span>
                <span className="font-semibold">{vklFormatCurrency(courtSubtotal)}</span>
              </div>
              {activeItems.length === 1 && slotPricing.breakdown.length > 0 && (
                <div className="pl-3 border-l-2 border-emerald-200 space-y-1 text-[11px] text-gray-500">
                  {slotPricing.breakdown.map((br, idx) => (
                    <div key={`${br.vkl_buoi}-${idx}`} className="flex justify-between">
                      <span>{vklFormatPeriodLabel(br.vkl_buoi)} ({br.vkl_gio_bat_dau}-{br.vkl_gio_ket_thuc})</span>
                      <span>{br.vkl_so_gio}h × {vklFormatCurrency(br.vkl_don_gia)} = {vklFormatCurrency(br.vkl_thanh_tien)}</span>
                    </div>
                  ))}
                </div>
              )}
              {activeItems.length > 1 && (
                <div className="pl-3 border-l-2 border-emerald-200 space-y-1 text-[11px] text-gray-500">
                  {itemDetails.map((d, idx) => (
                    <div key={`${d.item.courtId}-${idx}`} className="flex justify-between">
                      <span>{d.item.courtName} ({d.item.startTime} - {d.item.endTime}, {d.hoursCount}h)</span>
                      <span>{vklFormatCurrency(d.subtotal)}</span>
                    </div>
                  ))}
                </div>
              )}
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>
                    Ưu đãi VIP & Khuyến mãi
                    {isCocoPromo
                      ? ' (Giá sốc 110k/h)'
                      : promoApplied?.fixedDiscountAmount
                        ? ` (-${vklFormatCurrency(promoApplied.fixedDiscountAmount)})`
                        : (vipDiscountPercent + (promoApplied?.percent || 0) > 0 ? ` (${vipDiscountPercent + (promoApplied?.percent || 0)}%)` : '')}:
                  </span>
                  <span>- {vklFormatCurrency(discountAmount)}</span>
                </div>
              )}
              {serviceSubtotal > 0 && (
                <div className="flex justify-between text-gray-600">
                  <span>Phí dịch vụ & dụng cụ kèm:</span>
                  <span className="font-semibold">+ {vklFormatCurrency(serviceSubtotal)}</span>
                </div>
              )}
              {(isCompetition || note.toLowerCase().includes('thi đấu') || note.toLowerCase().includes('thi dau') || promoApplied?.gift) && (
                <div className="flex justify-between items-center text-cyan-800 font-bold bg-cyan-50/90 p-2 rounded-xl border border-cyan-200">
                  <span className="flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-cyan-600" />
                    <span>Quà tặng kèm: 02 chai nước khoáng mát lạnh (Thi đấu)</span>
                  </span>
                  <span className="font-black text-emerald-700 bg-white px-2 py-0.5 rounded border border-cyan-200 shadow-2xs">
                    0đ (Miễn phí)
                  </span>
                </div>
              )}
            </>
          ) : (
            <div className="flex justify-between text-gray-600">
              <span>Thanh toán hóa đơn đặt sân {bookingData.existingBookingCode}:</span>
              <span className="font-semibold">{vklFormatCurrency(grandTotal)}</span>
            </div>
          )}
          <div className="flex justify-between items-center pt-2 border-t border-gray-200 text-sm font-bold text-gray-900">
            <span>TỔNG CỘNG THANH TOÁN:</span>
            <span className="text-lg font-black text-emerald-700">{vklFormatCurrency(grandTotal)}</span>
          </div>
        </div>

        {formError && (
          <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            <span>{formError}</span>
          </div>
        )}

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <VklButton variant="outline" onClick={onClose} disabled={loading}>
            Quay lại
          </VklButton>
          <VklButton
            variant="amber"
            onClick={handleConfirmBooking}
            loading={loading}
            icon={<CheckCircle2 className="w-5 h-5" />}
            className="px-6 py-3"
          >
            {paymentMethod === 'vietqr'
              ? 'Xác nhận & Đã chuyển khoản VietQR'
              : 'Xác nhận đặt & Thanh toán tại sân'}
          </VklButton>
        </div>
      </div>
    </VklModal>
  );
};
