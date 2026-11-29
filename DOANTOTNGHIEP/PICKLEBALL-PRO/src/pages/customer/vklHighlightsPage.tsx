import React, { useState } from 'react';
import {
  Flame,
  MapPin,
  Phone,
  Sparkles,
  ArrowRight,
  Check,
  Tag,
  Zap,
} from 'lucide-react';
import { vklApi } from '../../services/vklapi';
import { vklSaveVoucherCode } from '../../data/vklMonthlyVouchers';
import { useVklAuth } from '../../contexts/vklAuthContext';
import { VklConsultationModal } from '../../components/consultation/vklConsultationModal';
import { VklConsultationSuccessModal } from '../../components/consultation/vklConsultationSuccessModal';
import { VklTuVan } from '../../types/vkltypes';

interface VklHighlightsPageProps {
  onNavigate: (view: string, param?: any) => void;
  onSelectCourtForBooking?: (court: any, date?: string, time?: string, options?: any) => void;
}

interface HighlightBanner {
  id: number;
  title: string;
  brand: string;
  subTitle: string;
  priceHighlight: string;
  image: string;
  address: string;
  phone: string;
  badges: string[];
  promoCode?: string;
  discountText?: string;
  ctaText: string;
  secondaryInfo?: string;
}

export const VklHighlightsPage: React.FC<VklHighlightsPageProps> = ({
  onNavigate,
}) => {
  const { currentUser } = useVklAuth();
  const activeUserId = currentUser?.vkl_ma_nguoi_dung ?? null;
  const settings = vklApi.getSettings();
  const courts = vklApi.getCourts();
  const [claimedPromo, setClaimedPromo] = useState<string | null>(null);

  // Consultation Modal & Success Modal states
  const [consultationModalOpen, setConsultationModalOpen] = useState(false);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [submittedConsultation, setSubmittedConsultation] = useState<VklTuVan | null>(null);
  const [selectedBanner, setSelectedBanner] = useState<HighlightBanner | null>(null);

  // 4 Primary Highlight Banners matching Image 2
  const highlightBanners: HighlightBanner[] = [
    {
      id: 1,
      brand: 'SWIN',
      title: 'PICKLEBALL QUẬN 7',
      subTitle: 'ƯU ĐÃI THÁNG VÀNG KHAI TRƯƠNG CỤM SÂN',
      priceHighlight: 'CHỈ CÒN TỪ 105K/GIỜ',
      image: '/images/courts/pickleball_center_court.jpg',
      address: '555 Trần Xuân Soạn, phường Tân Hưng, Quận 7, TP.HCM',
      phone: '0933 326 992',
      badges: ['KHÔNG GIAN HIỆN ĐẠI', 'CỤM 26 SÂN VƯỢT TIÊU CHUẨN', 'PHÙ HỢP LUYỆN TẬP & THI ĐẤU'],
      promoCode: 'SWIN105K',
      discountText: 'Giảm 30% giá thuê sân khi đặt vào Thứ 7 & Chủ nhật trong khung giờ 08:00 - 16:00',
      ctaText: 'ĐẶT LỊCH NGAY'
    },
    {
      id: 2,
      brand: 'SWIN PICKLEBALL CLUB',
      title: 'CHUẨN THI ĐẤU - THỂ THAO NĂNG ĐỘNG',
      subTitle: 'GIAO LƯU THỂ THAO & GHÉP ĐÔI TẬP LUYỆN',
      priceHighlight: 'SÂN CHỈ TỪ 80K/GIỜ • XÉ VÉ CHỈ TỪ 50K/VÉ',
      image: '/images/courts/pickleball_indoor_court.jpg',
      address: '123 Đường Láng, Đống Đa, Hà Nội',
      phone: settings.hotline || '0913.315.346',
      badges: ['KHÔNG GIAN HIỆN ĐẠI', 'CỤM 9 SÂN TIÊU CHUẨN', 'PHÙ HỢP LUYỆN TẬP & THI ĐẤU'],
      promoCode: 'PICKLE80K',
      discountText: 'Tặng kèm nước khoáng mát lạnh miễn phí khi ghi chú "để thi đấu" + bóng tập chuẩn USAPA',
      ctaText: 'ĐẶT LỊCH NGAY',
      secondaryInfo: 'TẶNG KÈM NƯỚC VÀ BÓNG'
    },
    {
      id: 3,
      brand: 'Coco PICKLECLUB',
      title: 'GIẢI NHIỆT MÙA HÈ',
      subTitle: 'CHECK-IN CÙNG NHÓM BẠN • TRẢI NGHIỆM ĐỈNH CAO',
      priceHighlight: 'GIÁ CHỈ TỪ 110K/GIỜ',
      image: '/images/courts/pickleball_outdoor_court.jpg',
      address: 'Khu liên hợp Thể thao Quốc gia, Hà Nội',
      phone: '0988 776 655',
      badges: ['GIẢM GIÁ GIỜ LẺ', 'SÂN NGOÀI TRỜI THOÁNG MÁT', 'HỖ TRỢ CHỤP ẢNH CHECK-IN'],
      promoCode: 'COCO110K',
      discountText: 'Đồng giá chỉ từ 110.000đ/giờ khi đặt các buổi sáng Thứ 2 đến Thứ 6 (06:00 - 12:00)',
      ctaText: 'ĐẶT LỊCH NGAY'
    },
    {
      id: 4,
      brand: 'Myrehab Matsuoka',
      title: 'ĐỪNG ĐỂ CHẤN THƯƠNG KẾT THÚC CUỘC CHƠI',
      subTitle: 'TRUNG TÂM PHỤC HỒI & TRỊ LIỆU THỂ THAO CHUYÊN SÂU',
      priceHighlight: 'TẶNG BUỔI KHÁM CƠ KHỚP MIỄN PHÍ',
      image: '/images/courts/pickleball_training_court.jpg',
      address: 'Phòng trị liệu Thể thao PicklePro Clinic, Hà Nội',
      phone: '0912 345 678',
      badges: ['BÁC SĨ THỂ THAO', 'GIÃN CƠ & CHỐNG CHẤN THƯƠNG', 'DÀNH CHO VẬN ĐỘNG VIÊN'],
      promoCode: 'MYREHAB',
      discountText: 'Tặng 1 buổi giãn cơ chuyên sâu 45 phút cho học viên và hội viên VIP',
      ctaText: 'ĐẶT LỊCH TƯ VẤN'
    }
  ];

  const handleActionClick = (banner: HighlightBanner) => {
    if (banner.id === 4 || banner.ctaText === 'ĐẶT LỊCH TƯ VẤN') {
      setSelectedBanner(banner);
      setConsultationModalOpen(true);
      return;
    }

    if (banner.promoCode) {
      vklSaveVoucherCode(banner.promoCode, activeUserId);
    }

    const formatLocalDate = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 is Sunday, 6 is Saturday

    if (banner.id === 1 || banner.promoCode === 'SWIN105K') {
      // 1. SWIN Pickleball Quận 7: Sang phần đặt sân trực quan. T7 & CN trong 08:00 - 16:00 giảm 30%, ngày thường giá cũ
      let nextWeekend = new Date(today);
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        const diff = 6 - dayOfWeek;
        nextWeekend.setDate(today.getDate() + diff);
      }
      const dateStr = formatLocalDate(nextWeekend);

      onNavigate('booking-visual', {
        campaign: 'swin_q7',
        promoCode: 'SWIN105K',
        facilityName: 'Pickleball Quận 7',
        targetDate: dateStr,
        defaultHours: ['08:00', '09:00']
      });
    } else if (banner.id === 3 || banner.promoCode === 'COCO110K') {
      // 2. Coco Giải nhiệt mùa hè: Sang phần đặt sân trực quan. T2 - T6 trong 06:00 - 12:00 giá từ 110k/giờ, các giờ còn lại giá như cũ
      let nextWeekday = new Date(today);
      if (dayOfWeek === 0) {
        nextWeekday.setDate(today.getDate() + 1);
      } else if (dayOfWeek === 6) {
        nextWeekday.setDate(today.getDate() + 2);
      }
      const dateStr = formatLocalDate(nextWeekday);

      onNavigate('booking-visual', {
        campaign: 'coco_summer',
        promoCode: 'COCO110K',
        facilityName: 'Coco Pickleclub - Giải Nhiệt Mùa Hè',
        targetDate: dateStr,
        defaultHours: ['06:00', '07:00']
      });
    } else if (banner.id === 2 || banner.promoCode === 'PICKLE80K') {
      // 3. SWIN Pickleball Club: Đặt sân ghi chú "để thi đấu" -> được tặng nước khoáng mát lạnh miễn phí
      const dateStr = formatLocalDate(today);
      onNavigate('booking-visual', {
        campaign: 'competition',
        promoCode: 'PICKLE80K',
        facilityName: 'SWIN Pickleball Club - Chuẩn Thi Đấu',
        targetDate: dateStr,
        isCompetition: true,
        note: 'để thi đấu',
        gift: 'Tặng kèm 02 chai nước khoáng mát lạnh miễn phí (Đặc quyền thi đấu)',
        defaultHours: ['08:00', '09:00']
      });
    } else {
      onNavigate('booking-visual');
    }
  };

  const handleClaimPromo = (code?: string) => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    vklSaveVoucherCode(code, activeUserId);
    setClaimedPromo(code);
    setTimeout(() => setClaimedPromo(null), 3000);
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] pb-24">
      {/* 1. TOP HEADER MATCHING IMAGE 2 */}
      <div className="bg-gradient-to-b from-[#0f8a43] to-[#0a6630] text-white px-4 sm:px-6 pt-6 pb-6 shadow-md">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-bold shadow-md">
              <Flame className="w-6 h-6 fill-slate-950" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black italic tracking-wider uppercase drop-shadow-sm font-sans">
                NỔI BẬT
              </h1>
              <p className="text-xs text-emerald-100 font-medium">
                Tổng hợp các chương trình ưu đãi, giá sốc & sự kiện thể thao hot nhất
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate('consultation-history')}
              className="px-3 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
              title="Xem lịch sử và tiến trình lịch tư vấn của bạn"
            >
              <span>Lịch sử tư vấn</span>
            </button>
            <button
              onClick={() => onNavigate('courses')}
              className="px-3.5 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
            >
              <span>Khám phá khóa học</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. HIGHLIGHT BANNER CARDS LIST MATCHING IMAGE 2 */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {claimedPromo && (
          <div className="p-4 bg-emerald-500 text-white rounded-2xl text-xs font-bold flex items-center justify-between shadow-lg animate-in fade-in duration-200">
            <span className="flex items-center gap-2">
              <Check className="w-5 h-5 text-amber-300" />
              Đã sao chép mã ưu đãi <strong>{claimedPromo}</strong>! Bạn có thể dán vào khung thanh toán khi đặt sân.
            </span>
            <button
              onClick={() => {
                const targetBanner = highlightBanners.find(b => b.promoCode === claimedPromo) || highlightBanners[0];
                handleActionClick(targetBanner);
              }}
              className="bg-white text-emerald-800 px-3 py-1 rounded-xl font-bold cursor-pointer hover:bg-amber-100 shadow-sm transition-transform active:scale-95"
            >
              Dùng ngay
            </button>
          </div>
        )}

        {highlightBanners.map((banner) => (
          <div
            key={banner.id}
            className="bg-white rounded-3xl overflow-hidden shadow-md border border-gray-100 group transition-all duration-300 hover:shadow-xl"
          >
            {/* Banner Top Image & Overlay */}
            <div className="relative h-64 sm:h-72 w-full overflow-hidden bg-slate-900">
              <img
                src={banner.image}
                alt={banner.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

              {/* Brand Top Left Pill */}
              <div className="absolute top-4 left-4 flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-red-600/90 text-white text-xs font-black tracking-wider uppercase shadow-md flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  {banner.brand}
                </span>
                {banner.promoCode && (
                  <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-amber-300 text-[11px] font-mono font-bold border border-amber-300/40">
                    CODE: {banner.promoCode}
                  </span>
                )}
              </div>

              {/* Content Overlay */}
              <div className="absolute bottom-4 left-4 right-4 text-white space-y-2">
                <span className="text-[11px] font-bold text-amber-400 uppercase tracking-widest block drop-shadow-sm">
                  {banner.subTitle}
                </span>
                <h3 className="text-xl sm:text-2xl font-black tracking-tight leading-tight uppercase drop-shadow-md">
                  {banner.title}
                </h3>

                {/* Big Price Highlight Pill matching screenshot */}
                <div className="flex items-center gap-3 pt-1">
                  <div className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-700 text-white font-black text-sm sm:text-base tracking-wide shadow-lg border border-red-400">
                    {banner.priceHighlight}
                  </div>
                  {banner.secondaryInfo && (
                    <span className="text-xs font-bold text-amber-300 bg-black/60 px-2.5 py-1 rounded-lg">
                      {banner.secondaryInfo}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Banner Bottom Card Body matching Image 2 */}
            <div className="p-5 sm:p-6 space-y-4 bg-white">
              {/* Address and Phone Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600 border-b border-gray-100 pb-3">
                <div className="flex items-center gap-1.5 min-w-0">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="truncate">{banner.address}</span>
                </div>
                <div className="flex items-center gap-1.5 text-gray-900 font-bold shrink-0">
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="font-mono">{banner.phone}</span>
                </div>
              </div>

              {/* 3 Badges Matching Image 2: [KHÔNG GIAN HIỆN ĐẠI] [CỤM 26 SÂN...] [PHÙ HỢP...] */}
              <div className="flex flex-wrap items-center gap-2 text-[10px] sm:text-xs font-bold text-gray-700">
                {banner.badges.map((b, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg bg-gray-100 border border-gray-200 flex items-center gap-1"
                  >
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>{b}</span>
                  </span>
                ))}
              </div>

              {/* Discount explanation */}
              {banner.discountText && (
                <p className="text-xs text-emerald-800 font-semibold bg-emerald-50 p-2.5 rounded-xl border border-emerald-100">
                  ⚡ {banner.discountText}
                </p>
              )}

              {/* Action Buttons Row: CTA Button (Golden Amber) + Copy Code */}
              <div className="pt-2 flex items-center gap-3">
                {banner.promoCode && (
                  <button
                    type="button"
                    onClick={() => handleClaimPromo(banner.promoCode)}
                    className="px-4 py-3 rounded-2xl border border-gray-300 hover:border-emerald-500 text-gray-700 hover:text-emerald-700 font-bold text-xs transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Tag className="w-4 h-4 text-emerald-600" />
                    <span>Lấy mã {banner.promoCode}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleActionClick(banner)}
                  className="flex-1 bg-[#f59e0b] hover:bg-[#d97706] text-slate-950 font-black text-xs sm:text-sm py-3.5 px-6 rounded-2xl shadow-md transition-transform hover:scale-[1.02] cursor-pointer flex items-center justify-center gap-2 uppercase tracking-wider"
                >
                  <Zap className="w-4 h-4 fill-slate-950" />
                  <span>{banner.ctaText}</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal 1: Biểu mẫu đăng ký đặt lịch tư vấn trị liệu thể thao */}
      <VklConsultationModal
        isOpen={consultationModalOpen}
        onClose={() => setConsultationModalOpen(false)}
        initialService={selectedBanner?.title ? `${selectedBanner.brand} - ${selectedBanner.title}` : 'Trung tâm phục hồi & trị liệu thể thao Myrehab Matsuoka'}
        initialPromoCode={selectedBanner?.promoCode || 'MYREHAB'}
        onSuccess={(consultation) => {
          setSubmittedConsultation(consultation);
          setSuccessModalOpen(true);
        }}
      />

      {/* Modal 2: Cửa sổ thông báo xác nhận thành công (Thay cho alert mặc định theo Mục 6 & 7) */}
      <VklConsultationSuccessModal
        isOpen={successModalOpen}
        onClose={() => setSuccessModalOpen(false)}
        consultation={submittedConsultation}
        onViewHistory={() => onNavigate('consultation-history')}
      />
    </div>
  );
};
