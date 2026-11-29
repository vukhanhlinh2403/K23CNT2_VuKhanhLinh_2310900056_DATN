import { VklVipPackage, VklKhuyenMai } from '../types/vkltypes';
import { VKL_VIP_PACKAGES, VKL_INITIAL_PROMOTIONS } from './vklinitialData';

export interface VklMonthlyVoucher {
  id: string;
  code: string;
  title: string;
  description: string;
  discountPercent: number;
  vipOnly?: boolean;
  vipRequiredTier?: 'weekly' | 'monthly' | 'diamond' | 'any_vip';
  validUntil: string;
  category: 'all' | 'vip' | 'golden_hour' | 'services';
  remainingCount: number;
  totalCount: number;
  featured?: boolean;
  minSpendText?: string;
}

export const VKL_MONTHLY_VOUCHERS: VklMonthlyVoucher[] = [
  {
    id: 'v_nov_all20',
    code: 'SANVOUCHER2026',
    title: 'Voucher Săn Tháng 11 - Toàn Hệ Thống',
    description: 'Áp dụng cho mọi khung giờ và tất cả các sân Pickleball PicklePro.',
    discountPercent: 20,
    validUntil: '30/12/2026',
    category: 'all',
    remainingCount: 42,
    totalCount: 100,
    featured: true,
    minSpendText: 'Đơn từ 150.000đ'
  },
  {
    id: 'v_nov_new10',
    code: 'PICKLEPRO10',
    title: 'Chào Bạn Mới - Tân Thủ Nhập Môn',
    description: 'Ưu đãi dành cho tất cả thành viên khi trải nghiệm đặt sân trực tuyến.',
    discountPercent: 10,
    validUntil: '30/12/2026',
    category: 'all',
    remainingCount: 180,
    totalCount: 200,
    minSpendText: 'Mọi đơn đặt sân'
  },
  {
    id: 'v_nov_vip_month',
    code: 'PROVIPTHANG30',
    title: 'Đặc Quyền Hội Viên Thẻ Tháng',
    description: 'Dành riêng cho khách hàng sở hữu gói VIP Pro, Elite hoặc Diamond.',
    discountPercent: 30,
    vipOnly: true,
    vipRequiredTier: 'monthly',
    validUntil: '30/12/2026',
    category: 'vip',
    remainingCount: 15,
    totalCount: 50,
    featured: true,
    minSpendText: 'Áp dụng kèm đặc quyền VIP Tháng'
  },
  {
    id: 'v_nov_vip_week',
    code: 'VIPTUAN20',
    title: 'Đặc Quyền Hội Viên Thẻ Tuần',
    description: 'Dành riêng cho khách hàng đã đăng ký thẻ VIP Rookie hoặc Warrior.',
    discountPercent: 20,
    vipOnly: true,
    vipRequiredTier: 'weekly',
    validUntil: '30/12/2026',
    category: 'vip',
    remainingCount: 28,
    totalCount: 60,
    minSpendText: 'Áp dụng kèm đặc quyền VIP Tuần'
  },
  {
    id: 'v_nov_diamond40',
    code: 'DIAMOND40',
    title: 'Siêu Voucher VIP Diamond Club 40%',
    description: 'Mức giảm tối đa 40% độc quyền cho hội viên VIP Kim Cương.',
    discountPercent: 40,
    vipOnly: true,
    vipRequiredTier: 'diamond',
    validUntil: '30/12/2026',
    category: 'vip',
    remainingCount: 8,
    totalCount: 20,
    featured: true,
    minSpendText: 'Hội viên VIP Diamond'
  },
  {
    id: 'v_nov_gold_hour',
    code: 'GIODEMVANG',
    title: 'Giờ Vàng Giao Lưu Tối (18:00 - 22:00)',
    description: 'Giảm 25% cho các ca tập tối sau giờ làm việc các ngày trong tuần.',
    discountPercent: 25,
    validUntil: '30/12/2026',
    category: 'golden_hour',
    remainingCount: 35,
    totalCount: 80,
    minSpendText: 'Áp dụng ca từ 18:00'
  },
  {
    id: 'v_nov_weekend',
    code: 'CUOITUANVUI',
    title: 'Đại Tiệc Cuối Tuần (Thứ 7 & Chủ Nhật)',
    description: 'Đặt sân cuối tuần cùng bạn bè và gia đình nhận ngay ưu đãi 15%.',
    discountPercent: 15,
    validUntil: '30/12/2026',
    category: 'golden_hour',
    remainingCount: 65,
    totalCount: 120,
    minSpendText: 'Đặt vào T7 hoặc CN'
  },
  {
    id: 'v_nov_services',
    code: 'FREESHIPNUOC',
    title: 'Combo Nước Uống + Giảm 15% Tiền Sân',
    description: 'Tặng 02 chai Pocari Sweat điện giải và giảm thêm 15% tổng hóa đơn.',
    discountPercent: 15,
    validUntil: '30/12/2026',
    category: 'services',
    remainingCount: 50,
    totalCount: 100,
    minSpendText: 'Áp dụng cho mọi khung giờ'
  }
];

export interface VklWheelPrize {
  id: string;
  code: string;
  percent: number;
  shortLabel: string;
  title: string;
  description: string;
  weight: number;
  rarityLabel: string;
  color: string;
  textColor: string;
}

export const VKL_WHEEL_PRIZES: VklWheelPrize[] = [
  {
    id: 'wheel_90',
    code: 'QUAYSAN90',
    percent: 90,
    shortLabel: '90% SÂN',
    title: 'Voucher Giảm 90% Sân',
    description: 'Siêu ưu đãi Vòng Quay: Giảm ngay 90% tiền thuê sân.',
    weight: 1, // Càng cao càng khó trúng (1%)
    rarityLabel: 'Siêu hiếm',
    color: '#e11d48',
    textColor: '#ffffff'
  },
  {
    id: 'wheel_80',
    code: 'QUAYSAN80',
    percent: 80,
    shortLabel: '80% SÂN',
    title: 'Voucher Giảm 80% Sân',
    description: 'Giải đặc biệt Vòng Quay: Giảm ngay 80% tiền thuê sân.',
    weight: 3, // Tỉ lệ trúng 3%
    rarityLabel: 'Cực hiếm',
    color: '#f59e0b',
    textColor: '#0f172a'
  },
  {
    id: 'wheel_70',
    code: 'QUAYSAN70',
    percent: 70,
    shortLabel: '70% SÂN',
    title: 'Voucher Giảm 70% Sân',
    description: 'Giải vàng Vòng Quay: Giảm ngay 70% tiền thuê sân.',
    weight: 6, // Tỉ lệ trúng 6%
    rarityLabel: 'Hiếm',
    color: '#7c3aed',
    textColor: '#ffffff'
  },
  {
    id: 'wheel_60',
    code: 'QUAYSAN60',
    percent: 60,
    shortLabel: '60% SÂN',
    title: 'Voucher Giảm 60% Sân',
    description: 'Giải bạc Vòng Quay: Giảm ngay 60% tiền thuê sân.',
    weight: 10, // Tỉ lệ trúng 10%
    rarityLabel: 'Ít gặp',
    color: '#0284c7',
    textColor: '#ffffff'
  },
  {
    id: 'wheel_10',
    code: 'QUAYSAN10',
    percent: 10,
    shortLabel: '10% SÂN',
    title: 'Voucher Giảm 10% Sân',
    description: 'Giải may mắn Vòng Quay: Giảm 10% tiền thuê sân.',
    weight: 80, // Tỉ lệ trúng 80%
    rarityLabel: 'Phổ biến',
    color: '#059669',
    textColor: '#ffffff'
  }
];

function formatDateDDMMYYYY(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatDateTagDDMM(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}${mm}`;
}

const SUNDAY_BATCH_THEMES = [
  { name: 'Chủ Nhật Rực Rỡ', bonusShift: 0 },
  { name: 'Tuần Lễ Bứt Phá', bonusShift: 2 },
  { name: 'Đại Tiệc Sân Cỏ', bonusShift: 5 },
  { name: 'Chủ Nhật Siêu Hội Viên', bonusShift: 3 }
];

export interface VklSundayBatchResult {
  vouchers: VklMonthlyVoucher[];
  isSundayToday: boolean;
  cycleStartStr: string;
  cycleEndStr: string;
  nextSundayStr: string;
  themeName: string;
  sundayTag: string;
}

export function vklGetWeeklySundayVouchers(refDate: Date = new Date()): VklSundayBatchResult {
  const dow = refDate.getDay(); // 0 = Chủ Nhật
  const isSundayToday = dow === 0;

  const latestSunday = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() - dow);
  const cycleEndSaturday = new Date(latestSunday.getFullYear(), latestSunday.getMonth(), latestSunday.getDate() + 6);
  const nextSunday = new Date(latestSunday.getFullYear(), latestSunday.getMonth(), latestSunday.getDate() + 7);

  const sundayTag = formatDateTagDDMM(latestSunday);
  const cycleStartStr = formatDateDDMMYYYY(latestSunday);
  const cycleEndStr = formatDateDDMMYYYY(cycleEndSaturday);
  const nextSundayStr = formatDateDDMMYYYY(nextSunday);

  // Chỉ số tuần cố định lấy mốc theo ngày Chủ Nhật hàng tuần
  const utcLatest = Date.UTC(latestSunday.getFullYear(), latestSunday.getMonth(), latestSunday.getDate());
  const weekIndex = Math.abs(Math.floor(utcLatest / (7 * 86400000)));
  const theme = SUNDAY_BATCH_THEMES[weekIndex % SUNDAY_BATCH_THEMES.length];
  const s = theme.bonusShift;

  const vouchers: VklMonthlyVoucher[] = [
    {
      id: `cn_${sundayTag}_all1`,
      code: `CN${sundayTag}SAN`,
      title: `Voucher ${theme.name} - Toàn Hệ Thống`,
      description: `Loạt ưu đãi mới cập nhật Chủ Nhật (${cycleStartStr}): áp dụng cho mọi khung giờ & tất cả các sân.`,
      discountPercent: 20 + s,
      validUntil: cycleEndStr,
      category: 'all',
      remainingCount: 45,
      totalCount: 100,
      featured: true,
      minSpendText: 'Cập nhật Chủ Nhật mới'
    },
    {
      id: `cn_${sundayTag}_all2`,
      code: `SANMOI${sundayTag}`,
      title: `Ưu Đãi Đặt Sân Trực Tuyến (${cycleStartStr})`,
      description: 'Mã mới phát hành Chủ Nhật hàng tuần dành cho tất cả thành viên đặt sân online.',
      discountPercent: 12 + s,
      validUntil: cycleEndStr,
      category: 'all',
      remainingCount: 120,
      totalCount: 150,
      minSpendText: 'Mọi đơn đặt sân'
    },
    {
      id: `cn_${sundayTag}_vip_m`,
      code: `VIPCN${sundayTag}`,
      title: 'Đặc Quyền VIP Tháng - Tuần Mới',
      description: 'Loạt mã mới cho hội viên VIP Pro, Elite hoặc Diamond khi đặt sân trong tuần.',
      discountPercent: 30 + s,
      vipOnly: true,
      vipRequiredTier: 'monthly',
      validUntil: cycleEndStr,
      category: 'vip',
      remainingCount: 25,
      totalCount: 50,
      featured: true,
      minSpendText: 'Đặc quyền VIP Tháng'
    },
    {
      id: `cn_${sundayTag}_vip_w`,
      code: `TUANVIP${sundayTag}`,
      title: 'Đặc Quyền VIP Tuần - Đợt Mới',
      description: 'Dành riêng cho khách hàng sở hữu thẻ VIP Rookie hoặc Warrior trong tuần mới.',
      discountPercent: 22 + s,
      vipOnly: true,
      vipRequiredTier: 'weekly',
      validUntil: cycleEndStr,
      category: 'vip',
      remainingCount: 35,
      totalCount: 60,
      minSpendText: 'Đặc quyền VIP Tuần'
    },
    {
      id: `cn_${sundayTag}_diamond`,
      code: `DIAMOND${sundayTag}`,
      title: `Siêu Voucher Diamond Club ${40 + s}%`,
      description: 'Mức chiết khấu cao nhất tuần mới dành riêng cho hội viên VIP Kim Cương.',
      discountPercent: 40 + s,
      vipOnly: true,
      vipRequiredTier: 'diamond',
      validUntil: cycleEndStr,
      category: 'vip',
      remainingCount: 12,
      totalCount: 20,
      featured: true,
      minSpendText: 'Hội viên VIP Diamond'
    },
    {
      id: `cn_${sundayTag}_gold`,
      code: `GIOVANG${sundayTag}`,
      title: 'Giờ Vàng Giao Lưu Tối (18:00 - 22:00)',
      description: 'Loạt mã tuần mới giảm sâu cho các ca tập tối sau giờ làm việc.',
      discountPercent: 25 + s,
      validUntil: cycleEndStr,
      category: 'golden_hour',
      remainingCount: 40,
      totalCount: 80,
      minSpendText: 'Áp dụng ca từ 18:00'
    },
    {
      id: `cn_${sundayTag}_weekend`,
      code: `CUOITUAN${sundayTag}`,
      title: 'Đại Tiệc Cuối Tuần (Thứ 7 & Chủ Nhật)',
      description: 'Đặt sân cuối tuần cùng nhóm bạn nhận ngay ưu đãi loạt voucher mới.',
      discountPercent: 18 + s,
      validUntil: cycleEndStr,
      category: 'golden_hour',
      remainingCount: 70,
      totalCount: 120,
      minSpendText: 'Đặt vào T7 hoặc CN'
    },
    {
      id: `cn_${sundayTag}_srv`,
      code: `NUOCFREE${sundayTag}`,
      title: `Combo Nước Điện Giải + Giảm ${15 + s}% Sân`,
      description: 'Tặng nước khoáng thể thao mát lạnh và giảm thêm tiền thuê sân trong tuần mới.',
      discountPercent: 15 + s,
      validUntil: cycleEndStr,
      category: 'services',
      remainingCount: 55,
      totalCount: 100,
      minSpendText: 'Áp dụng mọi khung giờ'
    }
  ];

  return {
    vouchers,
    isSundayToday,
    cycleStartStr,
    cycleEndStr,
    nextSundayStr,
    themeName: theme.name,
    sundayTag
  };
}

export function vklGetCountdownToNextSunday(now: Date = new Date()): string {
  const dow = now.getDay();
  const daysToAdd = dow === 0 ? 7 : 7 - dow;
  const nextSunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysToAdd, 0, 0, 0);
  const diffMs = Math.max(0, nextSunday.getTime() - now.getTime());
  const days = Math.floor(diffMs / 86400000);
  const hours = String(Math.floor((diffMs % 86400000) / 3600000)).padStart(2, '0');
  const mins = String(Math.floor((diffMs % 3600000) / 60000)).padStart(2, '0');
  const secs = String(Math.floor((diffMs % 60000) / 1000)).padStart(2, '0');
  if (days > 0) {
    return `${days} ngày ${hours}:${mins}:${secs}`;
  }
  return `${hours}:${mins}:${secs}`;
}

function findWeeklyVoucherAcrossCycles(code: string): VklMonthlyVoucher | null {
  const now = new Date();
  for (let w = 0; w <= 8; w++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - w * 7);
    const batch = vklGetWeeklySundayVouchers(d);
    const found = batch.vouchers.find(v => v.code === code);
    if (found) return found;
  }
  return null;
}

function getActiveDbPromotions(): VklKhuyenMai[] {
  try {
    const raw = localStorage.getItem('picklepro_promotions');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Bỏ qua lỗi đọc dữ liệu khuyến mãi
  }
  return VKL_INITIAL_PROMOTIONS;
}

export function vklGetVoucherMeta(rawCode: string): { code: string; title: string; description: string; discountPercent: number; isFixed?: boolean; fixedAmount?: number } | null {
  const code = rawCode.trim().toUpperCase();
  const dbPromo = getActiveDbPromotions().find(
    p => p.vkl_ma_khuyen_mai_code?.toUpperCase() === code && p.vkl_trang_thai === 'active'
  );
  if (dbPromo) {
    return {
      code: dbPromo.vkl_ma_khuyen_mai_code.toUpperCase(),
      title: dbPromo.vkl_ten_khuyen_mai,
      description: dbPromo.vkl_mo_ta || dbPromo.vkl_ten_khuyen_mai,
      discountPercent: dbPromo.vkl_loai_giam === 'percent' ? Number(dbPromo.vkl_gia_tri) : 0,
      isFixed: dbPromo.vkl_loai_giam === 'fixed',
      fixedAmount: dbPromo.vkl_loai_giam === 'fixed' ? Number(dbPromo.vkl_gia_tri) : undefined
    };
  }
  const weekly = findWeeklyVoucherAcrossCycles(code);
  if (weekly) {
    return {
      code: weekly.code,
      title: weekly.title,
      description: weekly.description,
      discountPercent: weekly.discountPercent
    };
  }
  const monthly = VKL_MONTHLY_VOUCHERS.find(v => v.code === code);
  if (monthly) {
    return {
      code: monthly.code,
      title: monthly.title,
      description: monthly.description,
      discountPercent: monthly.discountPercent
    };
  }
  const wheel = VKL_WHEEL_PRIZES.find(p => p.code === code);
  if (wheel) {
    return {
      code: wheel.code,
      title: wheel.title,
      description: wheel.description,
      discountPercent: wheel.percent
    };
  }
  return null;
}

export interface VklVoucherCalcResult {
  code: string;
  totalPercent: number;
  basePercent: number;
  vipBonusPercent: number;
  vipTierName: string;
  vipBadge: string;
  isCustomCode: boolean;
  message: string;
  specialPricePerHour?: number;
  fixedDiscountAmount?: number;
  gift?: string;
  isSpecialRateApplied?: boolean;
}

export interface VklBookingContext {
  date?: string;
  startTime?: string;
  endTime?: string;
  pricePerHour?: number;
  totalHours?: number;
  userId?: number | null;
}

export function vklCalculateVoucherDiscount(
  rawCode: string,
  userVipTier?: string | null,
  context?: VklBookingContext
): VklVoucherCalcResult | null {
  const code = rawCode.trim().toUpperCase();
  if (!code) return null;

  const scopeUserId = context?.userId;

  // Nếu voucher đã sử dụng hết lượt ở lần đặt sân trước -> không cho dùng lại
  if (vklIsVoucherUsed(code, scopeUserId)) {
    return null;
  }

  // Nếu voucher đã được người dùng lưu nhưng quá hạn 1 tháng -> không cho sử dụng
  if (vklIsSavedVoucherExpired(code, scopeUserId)) {
    return null;
  }

  const matchedDb = getActiveDbPromotions().find(
    p => p.vkl_ma_khuyen_mai_code?.toUpperCase() === code && p.vkl_trang_thai === 'active'
  );
  const matchedWeekly = findWeeklyVoucherAcrossCycles(code);
  const matchedMonthly = VKL_MONTHLY_VOUCHERS.find(v => v.code === code);
  const matchedWheel = VKL_WHEEL_PRIZES.find(p => p.code === code);

  let basePercent = matchedWheel
    ? matchedWheel.percent
    : matchedWeekly
      ? matchedWeekly.discountPercent
      : matchedMonthly
        ? matchedMonthly.discountPercent
        : matchedDb
          ? (matchedDb.vkl_loai_giam === 'percent' ? Number(matchedDb.vkl_gia_tri) : 0)
          : 10;
  const fixedDiscountAmount =
    matchedDb && matchedDb.vkl_loai_giam === 'fixed' ? Number(matchedDb.vkl_gia_tri) : undefined;

  let specialPricePerHour: number | undefined = undefined;
  let isSpecialRateApplied = false;
  let gift: string | undefined = undefined;
  let customMessage: string | undefined = undefined;

  let dayOfWeek = 1;
  let isWeekend = false;
  let isWeekday = true;
  if (context?.date) {
    const parts = context.date.split('-').map(Number);
    if (parts.length === 3) {
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      dayOfWeek = d.getDay();
      isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
    }
  } else {
    const today = new Date();
    dayOfWeek = today.getDay();
    isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
  }

  const startHour = context?.startTime ? parseInt(context.startTime.split(':')[0], 10) : 8;
  const endHour = context?.endTime ? parseInt(context.endTime.split(':')[0], 10) : (startHour + 2);

  // 1. SWIN105K
  if (code === 'SWIN105K') {
    const isHoursInRange = startHour >= 8 && startHour < 16;
    if (isWeekend && isHoursInRange) {
      basePercent = 30;
      isSpecialRateApplied = true;
      customMessage = `✓ Ưu đãi SWIN Pickleball Quận 7: Giảm 30% giá thuê sân (Thứ 7 & Chủ nhật, 08:00 - 16:00)!`;
    } else {
      basePercent = 0;
      isSpecialRateApplied = false;
      const reason = !isWeekend ? 'chỉ áp dụng vào Thứ 7 & Chủ Nhật (ngày thường giữ giá cũ)' : 'chỉ áp dụng khung giờ 08:00 - 16:00 (các giờ khác giữ giá cũ)';
      customMessage = `ℹ Mã SWIN105K ${reason}. (Giá giữ nguyên)`;
    }
  }

  // 2. COCO110K
  if (code === 'COCO110K') {
    const isMorningHours = startHour >= 6 && endHour <= 12;
    if (isWeekday && isMorningHours) {
      specialPricePerHour = 110000;
      isSpecialRateApplied = true;
      if (context?.pricePerHour && context.pricePerHour > 110000) {
        basePercent = Math.max(10, Math.round(((context.pricePerHour - 110000) / context.pricePerHour) * 100));
      } else {
        basePercent = 15;
      }
      customMessage = `✓ Ưu đãi Giải Nhiệt Mùa Hè: Đồng giá chỉ 110.000đ/giờ (Thứ 2 đến Thứ 6, 06:00 - 12:00)!`;
    } else {
      basePercent = 0;
      specialPricePerHour = undefined;
      isSpecialRateApplied = false;
      const reason = !isWeekday ? 'chỉ áp dụng từ Thứ 2 đến Thứ 6 (cuối tuần giữ giá cũ)' : 'chỉ áp dụng khung giờ sáng 06:00 - 12:00 (các giờ còn lại giữ giá cũ)';
      customMessage = `ℹ Mã COCO110K ${reason}. (Giá giữ nguyên)`;
    }
  }

  // 3. PICKLE80K
  if (code === 'PICKLE80K') {
    basePercent = 15;
    gift = 'Tặng kèm 02 chai nước khoáng mát lạnh và bóng tập thi đấu chuẩn USAPA (Ghi chú mục đích thi đấu)';
    customMessage = `✓ Kích hoạt mã PICKLE80K: Giảm giá sân và TẶNG NƯỚC UỐNG MIỄN PHÍ khi ghi chú mục đích thi đấu!`;
  }

  if (matchedDb && !customMessage) {
    customMessage = fixedDiscountAmount
      ? `✓ Áp dụng mã DB [${code}]: Giảm trực tiếp ${fixedDiscountAmount.toLocaleString('vi-VN')}đ${matchedDb.vkl_ten_khuyen_mai ? ` (${matchedDb.vkl_ten_khuyen_mai})` : ''}!`
      : `✓ Áp dụng mã DB [${code}]: Giảm ${basePercent}%${matchedDb.vkl_ten_khuyen_mai ? ` (${matchedDb.vkl_ten_khuyen_mai})` : ''}!`;
  }

  const vipPkg = userVipTier ? VKL_VIP_PACKAGES.find(p => p.id === userVipTier) : null;

  let vipBonusPercent = 0;
  let vipTierName = 'Hội viên Thường';
  let vipBadge = 'Tiêu chuẩn';

  if (vipPkg) {
    vipTierName = vipPkg.name;
    vipBadge = vipPkg.badge;
    if (vipPkg.id === 'diamond_month') {
      vipBonusPercent = 25;
    } else if (vipPkg.id === 'gold_month') {
      vipBonusPercent = 15;
    } else if (vipPkg.id === 'silver_month') {
      vipBonusPercent = 10;
    } else if (vipPkg.id === 'warrior_week') {
      vipBonusPercent = 8;
    } else if (vipPkg.id === 'rookie_week') {
      vipBonusPercent = 5;
    } else {
      vipBonusPercent = Math.max(5, Math.round(vipPkg.discountCourtPercent / 2));
    }
  }

  const maxCap = matchedWheel ? 100 : 60;
  const effectiveVipBonus = matchedWheel ? Math.min(vipBonusPercent, Math.max(0, 100 - basePercent)) : vipBonusPercent;
  const totalPercent = fixedDiscountAmount ? effectiveVipBonus : Math.min(maxCap, basePercent + effectiveVipBonus);

  let message = '';
  if (customMessage) {
    message = vipPkg && effectiveVipBonus > 0
      ? `${customMessage} (Cộng thêm ${effectiveVipBonus}% đặc quyền ${vipBadge})`
      : customMessage;
  } else if (matchedWheel) {
    message = vipPkg && effectiveVipBonus > 0
      ? `🎉 Voucher Vòng Quay [${code}]: Giảm ${basePercent}% tiền sân + ${effectiveVipBonus}% đặc quyền ${vipBadge} (Tổng ${totalPercent}%)!`
      : `🎉 Voucher Vòng Quay [${code}]: Đã áp dụng giảm trực tiếp ${basePercent}% tiền sân!`;
  } else if (vipPkg) {
    message = `✓ Kích hoạt mã [${code}] thành công! Đặc quyền ${vipBadge}: Giảm ${totalPercent}% (${basePercent}% voucher + ${vipBonusPercent}% thưởng VIP)`;
  } else {
    message = `✓ Kích hoạt mã [${code}] thành công! Giảm ${totalPercent}%. Mẹo: Nâng cấp gói VIP để nhận giảm tới 40% cho mã này!`;
  }

  return {
    code,
    totalPercent,
    basePercent,
    vipBonusPercent: effectiveVipBonus,
    vipTierName,
    vipBadge,
    isCustomCode: !matchedDb && !matchedWeekly && !matchedMonthly && !matchedWheel && code !== 'SWIN105K' && code !== 'COCO110K' && code !== 'PICKLE80K',
    message,
    specialPricePerHour,
    fixedDiscountAmount,
    gift,
    isSpecialRateApplied
  };
}

// Hàm hỗ trợ lưu trữ ví voucher đã thu thập (có hạn sử dụng 1 tháng từ ngày lưu) và theo dõi mã đã sử dụng theo từng tài khoản
const WALLET_STORAGE_KEY = 'vkl_user_saved_vouchers';
const USED_VOUCHERS_STORAGE_KEY = 'vkl_used_vouchers';
const FEATURED_CAMPAIGN_CODES = new Set(['SWIN105K', 'COCO110K', 'PICKLE80K']);

export interface VklSavedVoucherEntry {
  code: string;
  savedAt: string;
  expiresAt: string;
  savedAtStr: string;
  validUntilStr: string;
  isExpired: boolean;
}

interface VklStoredSavedVoucher {
  code: string;
  savedAt: string;
  expiresAt: string;
}

// Lấy định danh tài khoản hiện tại để tách biệt ví voucher giữa các tài khoản
function getCurrentUserScope(explicitUserId?: number | null): string {
  if (typeof explicitUserId === 'number' && explicitUserId > 0) {
    return `user_${explicitUserId}`;
  }
  if (explicitUserId === null) {
    return 'guest';
  }
  try {
    const raw = sessionStorage.getItem('picklepro_session_user');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.vkl_ma_nguoi_dung) {
        return `user_${parsed.vkl_ma_nguoi_dung}`;
      }
    }
  } catch {
    // Bỏ qua lỗi đọc phiên đăng nhập
  }
  return 'guest';
}

function getWalletStorageKey(userId?: number | null): string {
  return `${WALLET_STORAGE_KEY}_${getCurrentUserScope(userId)}`;
}

function getUsedVouchersStorageKey(userId?: number | null): string {
  return `${USED_VOUCHERS_STORAGE_KEY}_${getCurrentUserScope(userId)}`;
}

// Cộng đúng 1 tháng kể từ thời điểm người dùng lưu voucher (tránh tràn ngày cuối tháng)
function addOneMonthFromDate(savedDate: Date): Date {
  const exp = new Date(savedDate);
  const originalDay = exp.getDate();
  exp.setMonth(exp.getMonth() + 1);
  if (exp.getDate() < originalDay) {
    exp.setDate(0);
  }
  exp.setHours(23, 59, 59, 999);
  return exp;
}

function buildSavedRecord(code: string, savedDate: Date = new Date()): VklStoredSavedVoucher {
  const expDate = addOneMonthFromDate(savedDate);
  return {
    code: code.trim().toUpperCase(),
    savedAt: savedDate.toISOString(),
    expiresAt: expDate.toISOString()
  };
}

function toSavedVoucherEntry(record: VklStoredSavedVoucher, nowTime: number): VklSavedVoucherEntry {
  const savedDate = new Date(record.savedAt);
  const expDate = new Date(record.expiresAt);
  const validSaved = !Number.isNaN(savedDate.getTime()) ? savedDate : new Date(nowTime);
  const validExp = !Number.isNaN(expDate.getTime()) ? expDate : addOneMonthFromDate(validSaved);
  return {
    code: record.code.trim().toUpperCase(),
    savedAt: validSaved.toISOString(),
    expiresAt: validExp.toISOString(),
    savedAtStr: formatDateDDMMYYYY(validSaved),
    validUntilStr: formatDateDDMMYYYY(validExp),
    isExpired: validExp.getTime() < nowTime
  };
}

// Đọc toàn bộ bản ghi voucher đã lưu (bao gồm cả hạn sử dụng 1 tháng)
function readAllSavedVoucherEntries(userId?: number | null): VklSavedVoucherEntry[] {
  const now = new Date();
  const nowTime = now.getTime();
  const storageKey = getWalletStorageKey(userId);
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) {
      const defaults = ['PICKLE10', 'SANVOUCHER2026'].map((c) => buildSavedRecord(c, now));
      localStorage.setItem(storageKey, JSON.stringify(defaults));
      return defaults.map((r) => toSavedVoucherEntry(r, nowTime));
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const defaults = ['PICKLE10', 'SANVOUCHER2026'].map((c) => buildSavedRecord(c, now));
      localStorage.setItem(storageKey, JSON.stringify(defaults));
      return defaults.map((r) => toSavedVoucherEntry(r, nowTime));
    }

    let needsResave = false;
    const seen = new Set<string>();
    const normalized: VklStoredSavedVoucher[] = [];

    parsed.forEach((item) => {
      if (typeof item === 'string') {
        const upper = item.trim().toUpperCase();
        if (upper && !seen.has(upper)) {
          seen.add(upper);
          normalized.push(buildSavedRecord(upper, now));
          needsResave = true;
        }
      } else if (item && typeof item === 'object' && typeof item.code === 'string') {
        const upper = item.code.trim().toUpperCase();
        if (upper && !seen.has(upper)) {
          seen.add(upper);
          const savedAt = item.savedAt ? new Date(item.savedAt) : now;
          const validSaved = !Number.isNaN(savedAt.getTime()) ? savedAt : now;
          const expiresAt = item.expiresAt ? new Date(item.expiresAt) : addOneMonthFromDate(validSaved);
          const validExp = !Number.isNaN(expiresAt.getTime()) ? expiresAt : addOneMonthFromDate(validSaved);
          if (!item.savedAt || !item.expiresAt) needsResave = true;
          normalized.push({
            code: upper,
            savedAt: validSaved.toISOString(),
            expiresAt: validExp.toISOString()
          });
        }
      }
    });

    if (needsResave) {
      localStorage.setItem(storageKey, JSON.stringify(normalized));
    }

    return normalized.map((r) => toSavedVoucherEntry(r, nowTime));
  } catch {
    return ['PICKLE10', 'SANVOUCHER2026'].map((c) => toSavedVoucherEntry(buildSavedRecord(c, now), nowTime));
  }
}

export function vklGetUsedVoucherCodes(userId?: number | null): string[] {
  try {
    const raw = localStorage.getItem(getUsedVouchersStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((c) => String(c).trim().toUpperCase()) : [];
  } catch {
    return [];
  }
}

export function vklIsVoucherUsed(code: string, userId?: number | null): boolean {
  const upper = code.trim().toUpperCase();
  if (!upper || FEATURED_CAMPAIGN_CODES.has(upper)) return false;
  return vklGetUsedVoucherCodes(userId).includes(upper);
}

// Kiểm tra xem voucher đã lưu trong ví của người dùng đã quá hạn 1 tháng hay chưa
export function vklIsSavedVoucherExpired(code: string, userId?: number | null): boolean {
  const upper = code.trim().toUpperCase();
  if (!upper) return false;
  const entry = readAllSavedVoucherEntries(userId).find((e) => e.code === upper);
  return Boolean(entry && entry.isExpired);
}

// Lấy danh sách voucher đã lưu còn hiệu lực (chưa dùng và chưa quá hạn 1 tháng) kèm ngày hết hạn
export function vklGetSavedVoucherEntries(userId?: number | null): VklSavedVoucherEntry[] {
  const used = new Set(vklGetUsedVoucherCodes(userId));
  return readAllSavedVoucherEntries(userId).filter((e) => !used.has(e.code) && !e.isExpired);
}

export function vklGetSavedVoucherCodes(userId?: number | null): string[] {
  return vklGetSavedVoucherEntries(userId).map((e) => e.code);
}

// Lưu voucher vào ví người dùng với hạn sử dụng đúng 1 tháng kể từ lúc bấm lưu
export function vklSaveVoucherCode(code: string, userId?: number | null): boolean {
  try {
    const upper = code.trim().toUpperCase();
    if (!upper || vklIsVoucherUsed(upper, userId)) return false;

    const existingEntries = readAllSavedVoucherEntries(userId);
    const alreadyExists = existingEntries.some((e) => e.code === upper);
    if (!alreadyExists) {
      const updatedRecords: VklStoredSavedVoucher[] = [
        ...existingEntries.map((e) => ({
          code: e.code,
          savedAt: e.savedAt,
          expiresAt: e.expiresAt
        })),
        buildSavedRecord(upper, new Date())
      ];
      localStorage.setItem(getWalletStorageKey(userId), JSON.stringify(updatedRecords));
      window.dispatchEvent(new CustomEvent('vkl_voucher_wallet_updated', { detail: { code: upper } }));
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function vklConsumeVoucherCode(code: string, userId?: number | null): void {
  try {
    const upper = code.trim().toUpperCase();
    if (!upper) return;

    // Xóa khỏi ví đã lưu để số lượng mã còn lại giảm ngay lập tức
    const remainingRecords: VklStoredSavedVoucher[] = readAllSavedVoucherEntries(userId)
      .filter((e) => e.code !== upper)
      .map((e) => ({
        code: e.code,
        savedAt: e.savedAt,
        expiresAt: e.expiresAt
      }));
    localStorage.setItem(getWalletStorageKey(userId), JSON.stringify(remainingRecords));

    // Đánh dấu voucher thường/vòng quay/tuần/tự nhập là đã sử dụng hết lượt
    if (!FEATURED_CAMPAIGN_CODES.has(upper)) {
      const used = vklGetUsedVoucherCodes(userId);
      if (!used.includes(upper)) {
        used.push(upper);
        localStorage.setItem(getUsedVouchersStorageKey(userId), JSON.stringify(used));
      }
    }

    window.dispatchEvent(new CustomEvent('vkl_voucher_wallet_updated', { detail: { code: upper, consumed: true } }));
  } catch {
    // Bỏ qua lỗi lưu trữ trình duyệt
  }
}

export function vklIsVoucherSaved(code: string, userId?: number | null): boolean {
  const current = vklGetSavedVoucherCodes(userId);
  return current.includes(code.trim().toUpperCase());
}
