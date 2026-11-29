import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Gift,
  Sparkles,
  Crown,
  Copy,
  Check,
  Zap,
  Clock,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  RotateCw,
  Search,
  Wallet,
  Bookmark,
  Lock
} from 'lucide-react';
import { useVklAuth } from '../../contexts/vklAuthContext';
import { VKL_VIP_PACKAGES } from '../../data/vklinitialData';
import { vklFormatCurrency } from '../../utils/vklhelpers';
import {
  VKL_WHEEL_PRIZES,
  VklMonthlyVoucher,
  VklSavedVoucherEntry,
  VklWheelPrize,
  vklCalculateVoucherDiscount,
  vklGetSavedVoucherEntries,
  vklSaveVoucherCode,
  vklGetWeeklySundayVouchers,
  vklGetCountdownToNextSunday,
  vklGetVoucherMeta,
  vklGetUsedVoucherCodes,
  vklIsVoucherUsed,
  vklIsSavedVoucherExpired
} from '../../data/vklMonthlyVouchers';

interface VklMonthlyVouchersPageProps {
  onNavigate: (view: string, param?: any) => void;
  onApplyVoucherToBooking?: (code: string) => void;
}

const DAILY_SPIN_STORAGE_KEY = 'vkl_lucky_wheel_daily_v3';

function getTodayLocalStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getCountdownToMidnight(): string {
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
  const diffMs = Math.max(0, tomorrow.getTime() - now.getTime());
  const h = String(Math.floor(diffMs / 3600000)).padStart(2, '0');
  const m = String(Math.floor((diffMs % 3600000) / 60000)).padStart(2, '0');
  const s = String(Math.floor((diffMs % 60000) / 1000)).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

// Tạo khóa lưu lượt quay riêng biệt theo từng tài khoản (mỗi tài khoản 1 lượt/ngày)
function getDailySpinStorageKey(user?: { vkl_ma_nguoi_dung?: number; vkl_email?: string } | null): string {
  if (user?.vkl_ma_nguoi_dung) {
    return `${DAILY_SPIN_STORAGE_KEY}_user_${user.vkl_ma_nguoi_dung}`;
  }
  if (user?.vkl_email) {
    return `${DAILY_SPIN_STORAGE_KEY}_email_${user.vkl_email.trim().toLowerCase()}`;
  }
  return `${DAILY_SPIN_STORAGE_KEY}_guest`;
}

// Đọc trạng thái lượt quay hôm nay từ khóa riêng của tài khoản
function readAccountDailySpin(storageKey: string): { spun: boolean; prize: VklWheelPrize | null } {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { spun: false, prize: null };
    const parsed = JSON.parse(raw);
    if (parsed?.date === getTodayLocalStr()) {
      const matched = VKL_WHEEL_PRIZES.find(p => p.code === parsed.prizeCode) || parsed.prize || null;
      return { spun: true, prize: matched };
    }
    return { spun: false, prize: null };
  } catch {
    return { spun: false, prize: null };
  }
}

export const VklMonthlyVouchersPage: React.FC<VklMonthlyVouchersPageProps> = ({
  onNavigate,
  onApplyVoucherToBooking
}) => {
  const { currentUser } = useVklAuth();
  const activeUserId = currentUser?.vkl_ma_nguoi_dung ?? null;
  const spinStorageKey = useMemo(
    () => getDailySpinStorageKey(currentUser),
    [currentUser?.vkl_ma_nguoi_dung, currentUser?.vkl_email]
  );

  const [activeTab, setActiveTab] = useState<'all' | 'vip' | 'golden_hour' | 'services' | 'saved'>('all');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [savedEntries, setSavedEntries] = useState<VklSavedVoucherEntry[]>(() => vklGetSavedVoucherEntries(activeUserId));
  const savedCodes = useMemo(() => savedEntries.map(e => e.code), [savedEntries]);
  const [usedCodes, setUsedCodes] = useState<string[]>(() => vklGetUsedVoucherCodes(activeUserId));

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  // Ô nhập kiểm tra mã giảm giá trực tiếp
  const [testCodeInput, setTestCodeInput] = useState('');
  const [testResult, setTestResult] = useState<ReturnType<typeof vklCalculateVoucherDiscount> | null>(null);
  const [testUsedError, setTestUsedError] = useState('');

  // Trạng thái Vòng Quay May Mắn lưu theo từng tài khoản riêng biệt trong ngày
  const [todayStr, setTodayStr] = useState<string>(() => getTodayLocalStr());
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinDegree, setSpinDegree] = useState(0);
  const spinTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const initialDailyState = useMemo(() => readAccountDailySpin(spinStorageKey), []);

  const [hasSpunToday, setHasSpunToday] = useState<boolean>(initialDailyState.spun);
  const [spinPrize, setSpinPrize] = useState<VklWheelPrize | null>(initialDailyState.prize);
  const [countdownText, setCountdownText] = useState<string>(() => getCountdownToMidnight());
  const [sundayCountdownText, setSundayCountdownText] = useState<string>(() => vklGetCountdownToNextSunday());

  const weeklyData = useMemo(() => {
    void todayStr;
    return vklGetWeeklySundayVouchers(new Date());
  }, [todayStr]);

  // Khi người dùng đổi tài khoản -> nạp lại lượt quay trong ngày và ví voucher của đúng tài khoản đó
  useEffect(() => {
    if (spinTimeoutRef.current) {
      clearTimeout(spinTimeoutRef.current);
      spinTimeoutRef.current = null;
    }
    const accountSpin = readAccountDailySpin(spinStorageKey);
    setIsSpinning(false);
    setHasSpunToday(accountSpin.spun);
    setSpinPrize(accountSpin.prize);
    setSavedEntries(vklGetSavedVoucherEntries(activeUserId));
    setUsedCodes(vklGetUsedVoucherCodes(activeUserId));
    setTestResult(null);
    setTestUsedError('');
  }, [spinStorageKey, activeUserId]);

  // Đếm ngược sang ngày mới để mở khóa lượt quay lúc 00:00 và cập nhật đợt Chủ Nhật
  useEffect(() => {
    const timer = setInterval(() => {
      const currentDayStr = getTodayLocalStr();
      setTodayStr(prev => (prev !== currentDayStr ? currentDayStr : prev));
      setCountdownText(getCountdownToMidnight());
      setSundayCountdownText(vklGetCountdownToNextSunday());
      try {
        const raw = localStorage.getItem(spinStorageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.date !== currentDayStr && hasSpunToday && !isSpinning) {
            setHasSpunToday(false);
            setSpinPrize(null);
          }
        }
      } catch {
        // Bỏ qua lỗi đọc trạng thái quay thưởng
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [hasSpunToday, isSpinning, spinStorageKey]);

  // Đồng bộ danh sách voucher đã lưu và đã sử dụng theo tài khoản hiện tại
  useEffect(() => {
    const handleWalletUpdate = () => {
      setSavedEntries(vklGetSavedVoucherEntries(activeUserId));
      setUsedCodes(vklGetUsedVoucherCodes(activeUserId));
    };
    window.addEventListener('vkl_voucher_wallet_updated', handleWalletUpdate);
    return () => window.removeEventListener('vkl_voucher_wallet_updated', handleWalletUpdate);
  }, [activeUserId]);

  const currentVipPkg = currentUser?.vkl_vip_tier
    ? VKL_VIP_PACKAGES.find(p => p.id === currentUser.vkl_vip_tier)
    : null;

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleSaveVoucher = (code: string) => {
    if (vklIsVoucherUsed(code, activeUserId)) return;
    vklSaveVoucherCode(code, activeUserId);
    setSavedEntries(vklGetSavedVoucherEntries(activeUserId));
  };

  const handleUseVoucher = (code: string) => {
    if (vklIsVoucherUsed(code, activeUserId) || vklIsSavedVoucherExpired(code, activeUserId)) return;
    handleSaveVoucher(code);
    if (onApplyVoucherToBooking) {
      onApplyVoucherToBooking(code);
    } else {
      onNavigate('booking-visual', { promoCode: code });
    }
  };

  // Kiểm tra bất kỳ mã ưu đãi nào theo quy định ngày/điều kiện/lượt dùng/hạn 1 tháng
  const handleTestAnyCode = (e: React.FormEvent) => {
    e.preventDefault();
    setTestUsedError('');
    const upper = testCodeInput.trim().toUpperCase();
    if (!upper) return;
    if (vklIsVoucherUsed(upper, activeUserId)) {
      setTestResult(null);
      setTestUsedError(`Voucher [${upper}] đã được sử dụng để giảm giá khi đặt sân và đã hết lượt!`);
      return;
    }
    if (vklIsSavedVoucherExpired(upper, activeUserId)) {
      setTestResult(null);
      setTestUsedError(`Voucher [${upper}] đã hết hạn sử dụng (hạn 1 tháng kể từ ngày lưu)!`);
      return;
    }
    const res = vklCalculateVoucherDiscount(upper, currentUser?.vkl_vip_tier, { userId: activeUserId });
    setTestResult(res);
  };

  // Quay thưởng ngẫu nhiên có trọng số (% giảm càng cao tỉ lệ trúng càng thấp), lưu riêng theo từng tài khoản
  const handleSpinWheel = () => {
    if (isSpinning || hasSpunToday) return;

    const totalWeight = VKL_WHEEL_PRIZES.reduce((sum, p) => sum + p.weight, 0);
    let rand = Math.random() * totalWeight;
    let selected = VKL_WHEEL_PRIZES[VKL_WHEEL_PRIZES.length - 1];
    for (const item of VKL_WHEEL_PRIZES) {
      rand -= item.weight;
      if (rand <= 0) {
        selected = item;
        break;
      }
    }

    const selectedIdx = VKL_WHEEL_PRIZES.findIndex(p => p.code === selected.code);

    // Khóa lượt quay trong ngày ngay lập tức cho riêng tài khoản hiện tại
    try {
      localStorage.setItem(
        spinStorageKey,
        JSON.stringify({
          date: getTodayLocalStr(),
          prizeCode: selected.code,
          prize: selected,
          userId: activeUserId
        })
      );
    } catch {
      // Bỏ qua lỗi ghi localStorage
    }

    setHasSpunToday(true);
    setIsSpinning(true);
    setSpinPrize(null);

    // Căn chỉnh góc SVG: mỗi ô 72 độ, tâm ô thứ i nằm ở (i*72 + 36) độ theo chiều kim đồng hồ
    const segmentAngle = 360 / VKL_WHEEL_PRIZES.length; // Mỗi ô chiếm 72 độ
    const sliceCenterFromTop = selectedIdx * segmentAngle + segmentAngle / 2;
    const currentMod = ((spinDegree % 360) + 360) % 360;
    const targetMod = (360 - sliceCenterFromTop + 360) % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    const jitter = (Math.random() - 0.5) * 32; // Độ lệch an toàn trong nửa cung ±36 độ
    const newDegree = spinDegree + 360 * 6 + delta + jitter;

    setSpinDegree(newDegree);

    spinTimeoutRef.current = setTimeout(() => {
      setIsSpinning(false);
      // Không tự động lưu: để khách tự chọn Lưu / Dùng ngay / Sao chép
      setSpinPrize(selected);
      spinTimeoutRef.current = null;
    }, 3500);
  };

  // Tạo danh sách thống nhất cho tab "Đã lưu" — mọi voucher đã lưu có hạn dùng đúng 1 tháng kể từ ngày lưu
  const savedVoucherCards: VklMonthlyVoucher[] = useMemo(() => {
    return savedEntries.map((entry) => {
      const { code, validUntilStr, savedAtStr } = entry;
      const inCurrentWeek = weeklyData.vouchers.find(v => v.code === code);
      if (inCurrentWeek) {
        return {
          ...inCurrentWeek,
          validUntil: validUntilStr,
          minSpendText: `Hạn 1 tháng (lưu ${savedAtStr})`
        };
      }

      const meta = vklGetVoucherMeta(code);
      if (meta) {
        const isWheel = VKL_WHEEL_PRIZES.some(p => p.code === code);
        return {
          id: isWheel ? `wheel_${code}` : `saved_${code}`,
          code: meta.code,
          title: meta.title,
          description: meta.description,
          discountPercent: meta.discountPercent,
          validUntil: validUntilStr,
          category: 'all',
          remainingCount: 1,
          totalCount: 1,
          featured: meta.discountPercent >= 70,
          minSpendText: isWheel
            ? `Quà Vòng Quay • Lưu ${savedAtStr}`
            : `Hạn 1 tháng (lưu ${savedAtStr})`
        };
      }

      return {
        id: `custom_${code}`,
        code,
        title: `Mã Ưu Đãi Đã Lưu (${code})`,
        description: 'Mã giảm giá hợp lệ — tự động cộng thêm ưu đãi theo gói VIP của bạn.',
        discountPercent: 10,
        validUntil: validUntilStr,
        category: 'all',
        remainingCount: 1,
        totalCount: 1,
        minSpendText: `Hạn 1 tháng (lưu ${savedAtStr})`
      };
    });
  }, [savedEntries, weeklyData]);

  // Lọc danh sách voucher theo bộ lọc và đợt Chủ Nhật tự động
  const filteredVouchers = useMemo(() => {
    if (activeTab === 'saved') {
      return savedVoucherCards;
    }
    if (activeTab === 'all') return weeklyData.vouchers;
    return weeklyData.vouchers.filter(v => v.category === activeTab);
  }, [activeTab, weeklyData, savedVoucherCards]);

  // Hàm dựng đường dẫn SVG cho từng lát cắt vòng quay
  const describeWedge = (cx: number, cy: number, r: number, startAngleDeg: number, endAngleDeg: number) => {
    const startRad = (startAngleDeg * Math.PI) / 180;
    const endRad = (endAngleDeg * Math.PI) / 180;
    const x1 = cx + r * Math.cos(startRad);
    const y1 = cy + r * Math.sin(startRad);
    const x2 = cx + r * Math.cos(endRad);
    const y2 = cy + r * Math.sin(endRad);
    const largeArc = endAngleDeg - startAngleDeg > 180 ? 1 : 0;
    return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12 pb-24">
      {/* 1. Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-950 text-white p-6 sm:p-10 shadow-2xl border border-emerald-700/60">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider shadow-md">
            <Gift className="w-4 h-4" />
            <span>SỰ KIỆN SĂN VOUCHER THÁNG {currentMonth}/{currentYear}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Kho Voucher Hàng Tháng & <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-300 to-emerald-300">
              Đặc Quyền Giảm Tới 90%
            </span>
          </h1>

          <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed">
            Hệ thống nhận diện ưu đãi thông minh: <strong>nhập bất kỳ mã giảm giá nào</strong> đều hợp lệ và được chiết khấu dựa trên gói thẻ VIP bạn đã đăng ký!
          </p>

          {/* User VIP Badge Box */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            {currentVipPkg ? (
              <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-emerald-800/80 border border-emerald-600/80 shadow-md">
                <Crown className="w-5 h-5 text-amber-400" />
                <div className="text-xs">
                  <span className="text-emerald-300 block">Đặc quyền đang áp dụng:</span>
                  <strong className="text-white text-sm font-bold">
                    {currentVipPkg.name} ({currentVipPkg.badge}) - Giảm thêm đến {currentVipPkg.discountCourtPercent}%
                  </strong>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-xs">
                <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="text-amber-100">
                  Bạn đang ở hạng <strong>Hội viên Thường</strong> (giảm 10% khi nhập mã).
                </span>
                <button
                  onClick={() => onNavigate('vip')}
                  className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black transition-all cursor-pointer inline-flex items-center gap-1 shadow-sm"
                >
                  <Crown className="w-3.5 h-3.5" /> Nâng cấp VIP ngay
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/10 backdrop-blur-md text-xs text-white border border-white/15">
              <Wallet className="w-4 h-4 text-amber-400" />
              <span>Ví của bạn: <strong>{savedCodes.length} mã</strong> đã lưu</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Interactive Feature: NHẬP THỬ BẤT KỲ MÃ NÀO ĐỂ XEM ƯU ĐÃI VIP */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-md border border-gray-100 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              <h2 className="text-lg font-black text-slate-900">
                Thử Nghiệm Kích Hoạt Mã Ưu Đãi Bất Kỳ
              </h2>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Nhập bất kỳ mã nào (VD: <code>MYVOUCHER</code>, <code>T11VIP</code>, <code>QUAYSAN90</code>) để xem tỷ lệ giảm giá theo gói VIP của bạn.
            </p>
          </div>
          <span className="text-xs font-bold px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200 self-start sm:self-auto">
            ✓ Mọi mã đều có hiệu lực
          </span>
        </div>

        <form onSubmit={handleTestAnyCode} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={testCodeInput}
              onChange={(e) => setTestCodeInput(e.target.value.toUpperCase())}
              placeholder="Nhập bất kỳ từ khóa hoặc mã nào..."
              className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-xs sm:text-sm font-bold uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm rounded-2xl transition-all cursor-pointer shadow-md active:scale-98 flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            Kiểm tra mức giảm VIP
          </button>
        </form>

        {testUsedError && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-700 font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{testUsedError}</span>
          </div>
        )}

        {testResult && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm space-y-2 animate-in fade-in duration-200">
            <div className="flex items-center justify-between font-black text-emerald-900">
              <span className="flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-600" />
                Mã [{testResult.code}]: Hợp lệ & Đã kích hoạt
              </span>
              <span className="text-base sm:text-lg text-emerald-700 font-black">
                {testResult.fixedDiscountAmount && testResult.fixedDiscountAmount > 0
                  ? `Giảm ${vklFormatCurrency(testResult.fixedDiscountAmount)}${testResult.vipBonusPercent > 0 ? ` + ${testResult.vipBonusPercent}% VIP` : ''}`
                  : `Giảm ${testResult.totalPercent}%`}
              </span>
            </div>
            <p className="text-xs text-gray-700">
              {testResult.message}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleUseVoucher(testResult.code)}
                className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>Dùng mã [{testResult.code}] đặt sân ngay</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleSaveVoucher(testResult.code)}
                className="px-4 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                {savedCodes.includes(testResult.code) ? '✓ Đã lưu vào Ví' : 'Lưu vào Ví của tôi'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3. Minigame: VÒNG QUAY MAY MẮN SĂN VOUCHER HÀNG THÁNG */}
      <div className="bg-gradient-to-r from-amber-50 via-emerald-50 to-teal-50 rounded-3xl p-6 sm:p-10 border border-emerald-100 shadow-md">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/30 text-amber-900 text-xs font-black uppercase">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              Minigame Tháng {currentMonth}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              Vòng Quay May Mắn - Săn Mã Giờ Vàng
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              Mỗi ngày <strong>mỗi tài khoản</strong> có <strong>01 lượt quay miễn phí</strong> để săn các voucher giảm giá sân từ <strong>10% đến 90%</strong>. Sau khi quay trúng, bạn có thể chọn <strong>Lưu voucher</strong> vào ví (hạn dùng 1 tháng), <strong>Dùng ngay</strong> để đặt sân hoặc <strong>Sao chép mã</strong>!
            </p>

            {/* Các mức ưu đãi trong vòng quay (không hiển thị số lượng voucher) */}
            <div className="bg-white/85 rounded-2xl p-3.5 border border-emerald-200/70 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-black text-slate-700 uppercase tracking-wider">
                <span>Các mức ưu đãi trong vòng quay</span>
                <span className="text-rose-600 font-bold normal-case">Voucher % càng cao tỉ lệ trúng càng hiếm</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {VKL_WHEEL_PRIZES.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl p-2 bg-white border border-gray-200/80 shadow-2xs flex flex-col justify-between text-center gap-1"
                  >
                    <span
                      className="inline-block px-1.5 py-0.5 rounded-md text-[11px] font-black"
                      style={{ backgroundColor: p.color, color: p.textColor }}
                    >
                      -{p.percent}% sân
                    </span>
                    <span className="text-[10px] font-bold text-slate-600">
                      {p.rarityLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Prize Result Box when spun today & animation finished */}
            {spinPrize && !isSpinning && (
              <div className="p-4 rounded-2xl bg-white border-2 border-amber-400 shadow-lg space-y-3 animate-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                    🎉 KẾT QUẢ VÒNG QUAY HÔM NAY CỦA BẠN
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    {spinPrize.rarityLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-lg font-black text-slate-900">{spinPrize.title}</h4>
                    <p className="text-xs text-gray-500">
                      Mã ưu đãi: <strong className="text-emerald-700 text-sm font-mono">{spinPrize.code}</strong>
                    </p>
                  </div>
                  <span className="text-2xl sm:text-3xl font-black text-rose-600">-{spinPrize.percent}%</span>
                </div>

                {/* 3 Actions: Dùng ngay | Lưu voucher | Sao chép mã */}
                {usedCodes.includes(spinPrize.code) ? (
                  <div className="px-3.5 py-2 rounded-xl bg-gray-100 border border-gray-200 text-xs font-bold text-gray-500 inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <span>Voucher này đã được sử dụng xong</span>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleUseVoucher(spinPrize.code)}
                      className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
                    >
                      <span>Dùng ngay</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSaveVoucher(spinPrize.code)}
                      disabled={savedCodes.includes(spinPrize.code)}
                      className={`px-4 py-2 font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5 border ${
                        savedCodes.includes(spinPrize.code)
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300 cursor-default'
                          : 'bg-amber-400 hover:bg-amber-500 text-slate-950 border-amber-500 cursor-pointer shadow-xs'
                      }`}
                    >
                      {savedCodes.includes(spinPrize.code) ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Đã lưu vào ví</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-3.5 h-3.5" />
                          <span>Lưu voucher</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyCode(spinPrize.code)}
                      className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 border border-gray-200"
                    >
                      {copiedCode === spinPrize.code ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-700">Đã sao chép!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Sao chép mã</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Spin Button & Daily Limit Status */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={isSpinning || hasSpunToday}
                onClick={handleSpinWheel}
                className={`px-6 py-3.5 rounded-2xl font-black text-sm uppercase tracking-wider shadow-lg transition-all flex items-center gap-2 ${
                  isSpinning || hasSpunToday
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed shadow-none border border-slate-300'
                    : 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 scale-[1.02] active:scale-95 cursor-pointer'
                }`}
              >
                {hasSpunToday && !isSpinning ? (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>ĐÃ HẾT LƯỢT QUAY MIỄN PHÍ HÔM NAY</span>
                  </>
                ) : (
                  <>
                    <RotateCw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
                    <span>{isSpinning ? 'Đang quay...' : 'QUAY NGAY BÂY GIỜ'}</span>
                  </>
                )}
              </button>

              {hasSpunToday && !isSpinning ? (
                <div className="text-xs text-rose-700 font-semibold flex items-center gap-1.5 bg-rose-50 px-3 py-2 rounded-xl border border-rose-200">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {currentUser ? `${currentUser.vkl_ho_ten}: ` : ''}Chờ qua ngày mới để nhận lượt miễn phí (Còn <strong className="font-mono">{countdownText}</strong>)
                  </span>
                </div>
              ) : (
                <span className="text-xs text-gray-600 italic font-medium">
                  {currentUser ? `Tài khoản ${currentUser.vkl_ho_ten} • ` : ''}Miễn phí 1 lượt mỗi ngày • Chưa sử dụng hôm nay
                </span>
              )}
            </div>
          </div>

          {/* Crisp 5-Slice SVG Wheel */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center gap-3">
            <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center">
              {/* Top Pointer */}
              <div className="absolute -top-3 z-20 w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[24px] border-t-rose-600 filter drop-shadow-md" />

              {/* Rotating Wheel */}
              <div
                style={{
                  transform: `rotate(${spinDegree}deg)`,
                  transition: isSpinning ? 'transform 3.5s cubic-bezier(0.15, 0.9, 0.2, 1)' : 'none'
                }}
                className="w-full h-full rounded-full border-8 border-amber-400 shadow-2xl relative overflow-hidden bg-slate-900"
              >
                <svg viewBox="0 0 300 300" className="w-full h-full">
                  {VKL_WHEEL_PRIZES.map((prize, idx) => {
                    const sliceAngle = 360 / VKL_WHEEL_PRIZES.length; // Mỗi ô 72 độ
                    const startDeg = -90 + idx * sliceAngle;
                    const endDeg = startDeg + sliceAngle;
                    const midDeg = startDeg + sliceAngle / 2;
                    const pathData = describeWedge(150, 150, 148, startDeg, endDeg);

                    // Tọa độ chữ theo đường phân giác ở bán kính ~94
                    const midRad = (midDeg * Math.PI) / 180;
                    const tx = 150 + 94 * Math.cos(midRad);
                    const ty = 150 + 94 * Math.sin(midRad);

                    return (
                      <g key={prize.id}>
                        <path
                          d={pathData}
                          fill={prize.color}
                          stroke="#ffffff"
                          strokeWidth="2.5"
                        />
                        <g transform={`translate(${tx}, ${ty}) rotate(${midDeg + 90})`}>
                          <text
                            x="0"
                            y="5"
                            textAnchor="middle"
                            fill={prize.textColor}
                            fontSize="16"
                            fontWeight="900"
                            style={{ fontFamily: 'sans-serif' }}
                          >
                            {prize.shortLabel}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </svg>

                {/* Center Hub */}
                <div className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-slate-950 text-amber-300 font-black text-[11px] flex items-center justify-center border-4 border-amber-400 shadow-xl z-10 text-center leading-tight pointer-events-none">
                  PICKLE
                  <br />
                  PRO
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Voucher Category Tabs & Grid (Auto-updated every Sunday) */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                Danh Sách Voucher Tuần Mới (Cập Nhật Chủ Nhật)
              </h2>
              <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                {weeklyData.cycleStartStr} - {weeklyData.cycleEndStr}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Bấm "Thu thập" để lưu mã mới vào ví (hạn dùng 1 tháng từ ngày lưu), hoặc "Dùng ngay" để tự động áp dụng khi đặt sân.
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'vip', label: 'Đặc quyền VIP' },
              { id: 'golden_hour', label: 'Giờ vàng & Cuối tuần' },
              { id: 'services', label: 'Dịch vụ' },
              { id: 'saved', label: `Đã lưu (${savedCodes.length})` }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Sunday Auto-Update Banner */}
        <div
          className={`rounded-2xl px-4 py-3 border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
            weeklyData.isSundayToday
              ? 'bg-amber-50 border-amber-300 text-amber-950'
              : 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2 font-bold">
            <Sparkles className={`w-4 h-4 shrink-0 ${weeklyData.isSundayToday ? 'text-amber-600' : 'text-emerald-600'}`} />
            {weeklyData.isSundayToday ? (
              <span>
                Hôm nay Chủ Nhật ({weeklyData.cycleStartStr}): Hệ thống đã tự động cập nhật loạt voucher mới ({weeklyData.themeName}) — Hãy Thu thập hoặc Dùng ngay!
              </span>
            ) : (
              <span>
                Đang mở loạt voucher tuần {weeklyData.themeName} ({weeklyData.cycleStartStr} - {weeklyData.cycleEndStr}) • Tự động cập nhật loạt mới vào Chủ Nhật ({weeklyData.nextSundayStr})
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 font-semibold shrink-0 text-[11px] bg-white/80 px-3 py-1 rounded-xl border border-black/10">
            <Clock className="w-3.5 h-3.5" />
            <span>Đợt mới sau: <strong className="font-mono">{sundayCountdownText}</strong></span>
          </div>
        </div>

        {/* Voucher Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {filteredVouchers.map((voucher) => {
            const isSaved = savedCodes.includes(voucher.code);
            const isUsed = usedCodes.includes(voucher.code);

            return (
              <div
                key={voucher.id}
                className={`bg-white rounded-3xl border border-gray-200/80 shadow-sm transition-all overflow-hidden flex flex-col justify-between relative group ${
                  isUsed ? 'opacity-70' : 'hover:shadow-md'
                }`}
              >
                {/* Top Badge */}
                {isUsed ? (
                  <div className="absolute top-0 right-0 bg-slate-500 text-white text-[10px] font-black uppercase px-3 py-1 rounded-bl-xl shadow-xs">
                    Đã dùng hết
                  </div>
                ) : voucher.featured ? (
                  <div className="absolute top-0 right-0 bg-gradient-to-l from-rose-500 to-amber-500 text-white text-[10px] font-black uppercase px-3 py-1 rounded-bl-xl shadow-xs">
                    Hot tuần này
                  </div>
                ) : null}

                <div className="p-5 sm:p-6 space-y-4">
                  {/* Header Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {(() => {
                        const cardMeta = voucher.discountPercent === 0 ? vklGetVoucherMeta(voucher.code) : null;
                        const badgeText = cardMeta?.isFixed && cardMeta.fixedAmount
                          ? `-${Math.round(cardMeta.fixedAmount / 1000)}K`
                          : `${voucher.discountPercent}%`;
                        return (
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white font-black flex flex-col items-center justify-center shadow-md shrink-0">
                            <span className="text-base leading-none">{badgeText}</span>
                            <span className="text-[9px] uppercase tracking-wider font-semibold opacity-90">GIẢM</span>
                          </div>
                        );
                      })()}
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-sm sm:text-base font-black text-slate-900 group-hover:text-emerald-700 transition-colors">
                            {voucher.title}
                          </h3>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                          {voucher.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Conditions & Progress */}
                  <div className="space-y-2 pt-1 border-t border-dashed border-gray-200">
                    <div className="flex items-center justify-between text-[11px] text-gray-500">
                      <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                        <Clock className="w-3 h-3" /> Hạn dùng: {voucher.validUntil}
                      </span>
                      <span>{voucher.minSpendText || 'Không giới hạn'}</span>
                    </div>

                    {/* Progress Bar of remaining (only for weekly catalog items) */}
                    {!voucher.id.startsWith('wheel_') && !voucher.id.startsWith('saved_') && !voucher.id.startsWith('custom_') && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] text-gray-400 font-medium">
                          <span>Số lượng còn lại</span>
                          <span>{isUsed ? 0 : voucher.remainingCount}/{voucher.totalCount} voucher</span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-emerald-500 h-1.5 rounded-full"
                            style={{ width: `${isUsed ? 0 : (voucher.remainingCount / voucher.totalCount) * 100}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Action Strip - Ticket Perforation Effect */}
                <div className="bg-gray-50 px-5 py-3 border-t border-dashed border-gray-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <code className="text-xs font-black tracking-wider text-slate-800 bg-white px-2.5 py-1 rounded-lg border border-gray-200">
                      {voucher.code}
                    </code>
                    {!isUsed && (
                      <button
                        type="button"
                        onClick={() => handleCopyCode(voucher.code)}
                        className="p-1 text-gray-400 hover:text-emerald-700 cursor-pointer transition-colors"
                        title="Sao chép mã"
                      >
                        {copiedCode === voucher.code ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>

                  {isUsed ? (
                    <span className="px-3 py-1.5 text-xs font-bold rounded-xl bg-gray-200 text-gray-500">
                      Đã sử dụng hết
                    </span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveVoucher(voucher.code)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-colors cursor-pointer border ${
                          isSaved
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                            : 'bg-white hover:bg-gray-100 text-gray-700 border-gray-200'
                        }`}
                      >
                        {isSaved ? '✓ Đã lưu' : 'Thu thập'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleUseVoucher(voucher.code)}
                        className="px-4 py-1.5 text-xs font-black bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl transition-all cursor-pointer shadow-sm hover:shadow"
                      >
                        Dùng ngay
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {filteredVouchers.length === 0 && (
          <div className="p-12 text-center bg-gray-50 rounded-3xl border border-gray-200 text-gray-500 text-xs">
            Chưa có voucher nào trong danh mục này. Hãy thử chọn danh mục khác!
          </div>
        )}
      </div>
    </div>
  );
};
