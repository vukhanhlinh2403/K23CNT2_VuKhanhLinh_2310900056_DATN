import React from 'react';
import {
  Calendar,
  MapPin,
  Sparkles,
  Award,
  Crown,
  ChevronRight,
  CheckCircle2,
  Users,
  Zap,
  PhoneCall,
  BookOpen,
  Flame,
  Gift,
} from 'lucide-react';
import { VklButton } from '../../components/common/vklButton';
import { VklCourtCard } from '../../components/court/vklCourtCard';
import { useVklBooking } from '../../contexts/vklBookingContext';
import { VklSan } from '../../types/vkltypes';
import { vklFormatCurrency, vklGetCourtMinPrice } from '../../utils/vklhelpers';

interface VklHomePageProps {
  onNavigate: (view: string, param?: any) => void;
  onSelectCourtForBooking: (court: VklSan) => void;
}

export const VklHomePage: React.FC<VklHomePageProps> = ({
  onNavigate,
  onSelectCourtForBooking
}) => {
  const { courts, pricing } = useVklBooking();
  const availableCourts = courts.filter(c => c.vkl_trang_thai === 'available');
  const minHourlyRate = vklGetCourtMinPrice(pricing);

  return (
    <div className="space-y-16 pb-20">
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-emerald-950 text-white pt-12 pb-24 px-4 sm:px-6 lg:px-8 rounded-b-[40px] shadow-xl">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-7xl mx-auto relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-xs font-bold tracking-wide">
              <Sparkles className="w-4 h-4 text-amber-400 animate-spin" />
              <span>Nền Tảng Cho Thuê Sân Pickleball Hàng Đầu 2026</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-white">
              Cho thuê sân <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300">Pickleball</span> chuyên nghiệp, hiện đại
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              Sân chất lượng cao chuẩn USAPA, dàn đèn LED chống chói đỉnh cao, dịch vụ tận tâm. Trải nghiệm thể thao tuyệt vời cùng hệ thống đặt sân trực quan theo thời gian thực!
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <VklButton
                variant="amber"
                size="lg"
                onClick={() => onNavigate('booking-visual')}
                icon={<Calendar className="w-5 h-5" />}
              >
                Đặt sân trực quan ngay
              </VklButton>
              <VklButton
                variant="outline"
                size="lg"
                onClick={() => onNavigate('court-list')}
                className="text-white border-white/30 hover:bg-white/10"
              >
                Xem danh sách 10 sân
              </VklButton>
              <VklButton
                variant="secondary"
                size="lg"
                onClick={() => onNavigate('vip')}
                icon={<Crown className="w-5 h-5 text-amber-500" />}
                className="border-amber-300/40 text-amber-300 bg-amber-950/40 hover:bg-amber-900/50"
              >
                Thẻ VIP Tuần & Tháng
              </VklButton>
            </div>
            
            <div className="pt-6 grid grid-cols-3 gap-4 border-t border-slate-800/80 max-w-lg text-xs">
              <div>
                <span className="text-2xl font-black text-amber-400 block">10</span>
                <span className="text-slate-400 font-medium">Sân chuẩn thi đấu</span>
              </div>
              <div>
                <span className="text-2xl font-black text-emerald-400 block">06:00 - 22:00</span>
                <span className="text-slate-400 font-medium">Mở cửa hằng ngày</span>
              </div>
              <div>
                <span className="text-2xl font-black text-teal-400 block">100%</span>
                <span className="text-slate-400 font-medium">Xác nhận tức thì</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="relative rounded-3xl overflow-hidden border-2 border-emerald-500/30 shadow-2xl bg-slate-900 group">
              <img
                src="/images/courts/pickleball_center_court.jpg"
                alt="Pickleball Court"
                referrerPolicy="no-referrer"
                className="w-full h-80 sm:h-96 object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 bg-slate-900/90 backdrop-blur-md p-4 rounded-2xl border border-white/10 text-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-amber-400 flex items-center gap-1.5">
                    <Zap className="w-4 h-4" /> Cụm sân trung tâm Đống Đa
                  </span>
                  <span className="text-[11px] text-emerald-400 font-bold bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-800">
                    Đang sẵn sàng {availableCourts.length} sân
                  </span>
                </div>
                <p className="text-slate-300 text-[11px]">
                  123 Đường Láng, Hà Nội • Đèn LED cao cấp • Có điều hòa & phòng tắm
                </p>
                <button
                  onClick={() => onNavigate('booking-visual')}
                  className="mt-3 w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-center transition-colors cursor-pointer flex items-center justify-center gap-1"
                >
                  <span>Mở bảng giờ trực quan</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-3xl border border-emerald-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4 font-bold">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-gray-900">Sân Đạt Chuẩn Quốc Tế</h3>
            <p className="text-xs text-gray-500 mt-2 leading-relaxed">
              Mặt sân đệm giảm chấn cao cấp, vạch kẻ sắc nét chống lóa mắt, kích thước tiêu chuẩn USAPA.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4 font-bold">
              <MapPin className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-gray-900">Vị Trí Thuận Tiện</h3>
            <p className="text-xs text-gray-500 mt-2 leading-relaxed">
              Tọa lạc tại 123 Đường Láng, Đống Đa, giao thông thuận tiện, bãi đỗ xe ô tô và xe máy rộng rãi.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-amber-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4 font-bold">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-gray-900">Giá Cả Hợp Lý & VIP</h3>
            <p className="text-xs text-gray-500 mt-2 leading-relaxed">
              Chỉ từ {vklFormatCurrency(minHourlyRate)}/giờ. Ưu đãi chiết khấu lên đến 35% khi đăng ký thẻ VIP theo tuần và theo tháng.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-purple-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mb-4 font-bold">
              <PhoneCall className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-gray-900">Hỗ Trợ Tận Tâm 24/7</h3>
            <p className="text-xs text-gray-500 mt-2 leading-relaxed">
              Đội ngũ lễ tân chuyên nghiệp, trọng tài và HLV hướng dẫn nhiệt tình cho cả người mới bắt đầu.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2.5 py-1 rounded-md">
              <Award className="w-3.5 h-3.5" /> Hệ Thống Sân Thi Đấu
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
              Các Sân PicklePro Tiêu Biểu
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Tùy chọn sân trong nhà có điều hòa hoặc sân ngoài trời thoáng mát
            </p>
          </div>
          <button
            onClick={() => onNavigate('court-list')}
            className="text-xs sm:text-sm font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 cursor-pointer"
          >
            <span>Xem tất cả 10 sân</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {availableCourts.slice(0, 6).map((court) => (
            <VklCourtCard
              key={court.vkl_ma_san}
              court={court}
              onBook={(c) => onSelectCourtForBooking(c)}
              onViewDetail={(c) => onNavigate('court-detail', c.vkl_ma_san)}
            />
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-[36px] bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 p-1 shadow-2xl">
          <div className="bg-slate-950 text-white rounded-[34px] p-6 sm:p-10 relative overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="space-y-4 max-w-2xl relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 text-xs font-black uppercase">
                <Gift className="w-4 h-4 text-amber-400" />
                <span>KHO VOUCHER THÁNG 12/2026</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                Săn Voucher Hàng Tháng & <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-300">
                  Nhận Ưu Đãi Giảm Tới 40%
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Đặc biệt: <strong>Mọi mã giảm giá bạn nhập đều có hiệu lực</strong> và được nhân đôi đặc quyền chiết khấu theo gói thẻ VIP bạn đã đăng ký! Quay vòng quay may mắn để nhận thêm nhiều mã độc quyền mỗi ngày.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('monthly-vouchers')}
                  className="px-6 py-3 bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-500 hover:to-yellow-500 text-slate-950 font-black text-xs sm:text-sm rounded-2xl shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer flex items-center gap-2"
                >
                  <Gift className="w-4 h-4" />
                  <span>Săn Voucher Tháng 12 Ngay</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('booking-visual')}
                  className="px-5 py-3 bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 font-bold text-xs sm:text-sm rounded-2xl transition-colors cursor-pointer"
                >
                  Đặt sân dùng mã luôn
                </button>
              </div>
            </div>

            <div className="relative z-10 flex flex-col sm:flex-row lg:flex-col gap-3 w-full lg:w-80 shrink-0">
              <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/15 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-black text-amber-300 uppercase block">VOUCHER TOÀN SÀN</span>
                  <strong className="text-white text-base">SANVOUCHER2026</strong>
                  <span className="text-xs text-gray-300 block">Giảm 20% đặt sân</span>
                </div>
                <button
                  onClick={() => onNavigate('monthly-vouchers')}
                  className="px-3 py-1.5 bg-amber-400 text-slate-950 font-black text-xs rounded-xl cursor-pointer hover:bg-amber-300"
                >
                  Thu thập
                </button>
              </div>

              <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/15 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-black text-emerald-400 uppercase block">ĐẶC QUYỀN VIP THÁNG</span>
                  <strong className="text-white text-base">PROVIPTHANG30</strong>
                  <span className="text-xs text-gray-300 block">Giảm 30% cho VIP</span>
                </div>
                <button
                  onClick={() => onNavigate('monthly-vouchers')}
                  className="px-3 py-1.5 bg-emerald-500 text-white font-black text-xs rounded-xl cursor-pointer hover:bg-emerald-400"
                >
                  Thu thập
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[36px] bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-900 text-white p-8 sm:p-12 border border-emerald-800/80 shadow-2xl">
          <div className="absolute top-0 right-0 w-80 h-80 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                <Crown className="w-4 h-4" /> ĐẶC QUYỀN HỘI VIÊN VIP
              </div>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                Đăng Ký Thẻ VIP Nhận Đặc Quyền <span className="text-amber-400">Theo Tuần & Theo Tháng</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                Tiết kiệm lên tới 35% chi phí thuê sân, tặng kèm giờ chơi miễn phí, giữ lịch cố định không sợ hết chỗ, miễn phí mượn vợt xịn và nước uống thể thao.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span><strong>Gói Tuần:</strong> Linh hoạt, giảm 10% - 20%, tặng 1-2h chơi</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span><strong>Gói Tháng:</strong> Giữ slot cố định, giảm tới 35%, tặng 15h chơi</span>
                </div>
              </div>

              <div className="pt-4">
                <VklButton
                  variant="amber"
                  size="lg"
                  onClick={() => onNavigate('vip')}
                  icon={<Crown className="w-5 h-5 text-slate-950" />}
                >
                  Xem chi tiết các gói Thẻ VIP
                </VklButton>
              </div>
            </div>

            <div className="lg:col-span-4 bg-white/10 backdrop-blur-md p-6 rounded-3xl border border-white/15 text-center space-y-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Gói được chọn nhiều nhất
              </span>
              <h4 className="text-xl font-black text-white">VIP Tháng Vàng - Gold</h4>
              <p className="text-3xl font-black text-amber-400">
                1.290.000 ₫<span className="text-xs text-white/80 font-normal">/30 ngày</span>
              </p>
              <ul className="text-xs text-slate-200 text-left space-y-2 pt-2 border-t border-white/10">
                <li>• Giảm 25% trực tiếp giá thuê sân</li>
                <li>• Tặng 08 giờ chơi miễn phí</li>
                <li>• Giữ cố định 2 buổi/tuần</li>
                <li>• Miễn phí toàn bộ vợt & bóng</li>
              </ul>
              <button
                onClick={() => onNavigate('vip')}
                className="w-full py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Đăng ký ngay
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Khóa học Pickleball */}
          <div className="bg-gradient-to-br from-emerald-900 to-teal-950 rounded-3xl p-7 text-white shadow-xl border border-emerald-700/60 flex flex-col justify-between space-y-5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-44 h-44 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
            <div className="relative z-10 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-bold uppercase tracking-wider">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Khám phá & Đào tạo</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                Khóa Học Pickleball Chuyên Nghiệp
              </h3>
              <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                Được đào tạo cùng đội ngũ huấn luyện viên có chứng chỉ quốc tế (USAPA), lớp học từ cơ bản đến nâng cao kỹ thuật chiến thuật đôi.
              </p>
              <div className="pt-2 flex flex-wrap gap-2 text-[11px] font-bold text-emerald-200">
                <span className="bg-emerald-800/60 px-2.5 py-1 rounded-lg">✓ Lớp cơ bản & nhập môn</span>
                <span className="bg-emerald-800/60 px-2.5 py-1 rounded-lg">✓ Kỹ thuật nâng cao</span>
                <span className="bg-emerald-800/60 px-2.5 py-1 rounded-lg">✓ Lớp Kids & Gia đình</span>
              </div>
            </div>

            <div className="relative z-10 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('courses')}
                className="w-full sm:w-auto bg-white hover:bg-emerald-50 text-emerald-900 font-black text-xs px-6 py-3 rounded-2xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 group-hover:gap-3"
              >
                <span>Xem danh sách khóa học</span>
                <ChevronRight className="w-4 h-4 text-emerald-700" />
              </button>
            </div>
          </div>

          {/* Mục Nổi Bật */}
          <div className="bg-gradient-to-br from-amber-500 via-orange-600 to-rose-700 rounded-3xl p-7 text-white shadow-xl border border-amber-400/40 flex flex-col justify-between space-y-5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-44 h-44 bg-yellow-300/20 rounded-full blur-2xl pointer-events-none" />
            <div className="relative z-10 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/20 text-white border border-white/20 text-xs font-black uppercase tracking-wider">
                <Flame className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                <span>Chương trình nổi bật</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                Săn Ưu Đãi Giá Sốc & Giải Đấu Hot
              </h3>
              <p className="text-xs sm:text-sm text-amber-100 leading-relaxed">
                Khám phá cụm sân tiêu chuẩn hàng đầu, vé xé chỉ từ 50K/vé tặng kèm nước và bóng, giờ vàng giá từ 80K/giờ và các giải đấu hấp dẫn.
              </p>
              <div className="pt-2 flex flex-wrap gap-2 text-[11px] font-bold text-amber-100">
                <span className="bg-black/25 px-2.5 py-1 rounded-lg">🔥 Swin Pickleball</span>
                <span className="bg-black/25 px-2.5 py-1 rounded-lg">🔥 Coco Club 110K</span>
                <span className="bg-black/25 px-2.5 py-1 rounded-lg">🔥 Myrehab Matsuoka</span>
              </div>
            </div>

            <div className="relative z-10 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('highlights')}
                className="w-full sm:w-auto bg-slate-950 hover:bg-slate-900 text-amber-400 font-black text-xs px-6 py-3 rounded-2xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 group-hover:gap-3"
              >
                <span>Xem mục Nổi bật ngay</span>
                <ChevronRight className="w-4 h-4 text-amber-400" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
            Thanh toán linh hoạt
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            Hỗ Trợ 2 Hình Thức Thanh Toán Thuận Tiện
          </h2>
          <p className="text-xs sm:text-sm text-gray-500">
            Đáp ứng mọi nhu cầu của người chơi và đội nhóm
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-md hover:border-emerald-300 transition-all space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-md shadow-emerald-600/20">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">1. Thanh Toán Trực Tuyến (VietQR)</h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              Sau khi chọn sân và giờ chơi, hệ thống tự động sinh mã VietQR với chính xác số tiền và cú pháp chuyển khoản. Khách hàng quét mã qua ứng dụng ngân hàng bất kỳ để xác nhận tức thì.
            </p>
            <div className="pt-2 flex flex-wrap gap-2 text-xs font-semibold text-emerald-800">
              <span className="px-2.5 py-1 bg-emerald-50 rounded-lg">✓ Tự động duyệt</span>
              <span className="px-2.5 py-1 bg-emerald-50 rounded-lg">✓ Giữ chỗ 100%</span>
              <span className="px-2.5 py-1 bg-emerald-50 rounded-lg">✓ Biên lai điện tử</span>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-md hover:border-blue-300 transition-all space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-md shadow-blue-600/20">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">2. Trực Tiếp Tại Sân Sau Khi Chơi</h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              Đặt sân trước với trạng thái chưa thanh toán, nhận vé và đến sân đúng giờ. Sau khi kết thúc trận đấu, khách hàng có thể thanh toán trực tiếp bằng tiền mặt hoặc thẻ tại quầy lễ tân.
            </p>
            <div className="pt-2 flex flex-wrap gap-2 text-xs font-semibold text-blue-800">
              <span className="px-2.5 py-1 bg-blue-50 rounded-lg">✓ Không cần thẻ ngân hàng</span>
              <span className="px-2.5 py-1 bg-blue-50 rounded-lg">✓ Thanh toán sau trận</span>
              <span className="px-2.5 py-1 bg-blue-50 rounded-lg">✓ Xuất hóa đơn đỏ</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
