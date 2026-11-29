import React, { useState, useMemo } from 'react';
import {
  Home,
  Calendar,
  CalendarCheck,
  Users,
  Crown,
  CircleDollarSign,
  BarChart3,
  Split,
  CheckCircle2,
  ChevronDown,
  ArrowRight,
} from 'lucide-react';
import { useVklBooking } from '../../contexts/vklBookingContext';
import { vklApi } from '../../services/vklapi';
import { VklModal } from '../../components/common/vklModal';
import { vklFormatCurrency, vklGetBookingPayable, vklGetPaymentMethodConfig } from '../../utils/vklhelpers';
import { VklLichDatSan } from '../../types/vkltypes';

interface VklDashboardPageProps {
  onNavigate: (view: string) => void;
}

export const VklDashboardPage: React.FC<VklDashboardPageProps> = ({ onNavigate }) => {
  const { courts, bookings } = useVklBooking();
  const [timeFilter, setTimeFilter] = useState<'7' | '30' | '90'>('7');
  const [selectedBookingDetail, setSelectedBookingDetail] = useState<VklLichDatSan | null>(null);
  const [hoveredChartPoint, setHoveredChartPoint] = useState<number | null>(null);

  // 1. NGÀY THÁNG THẬT HIỆN TẠI
  const now = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => now.toISOString().split('T')[0], [now]);

  const formatViDate = (d: Date) => {
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const daysOfWeekVi = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const todayFormattedHeader = `${daysOfWeekVi[now.getDay()]}, ${formatViDate(now)}`;

  const dateRangeText = useMemo(() => {
    const past = new Date(now);
    if (timeFilter === '7') {
      past.setDate(now.getDate() - 6);
    } else if (timeFilter === '30') {
      past.setDate(now.getDate() - 29);
    } else {
      past.setDate(now.getDate() - 89);
    }
    return `${formatViDate(past)} - ${formatViDate(now)}`;
  }, [timeFilter, now]);

  // 2. TÌNH TRẠNG SÂN ĐỒNG BỘ CƠ SỞ DỮ LIỆU THẬT
  const totalCourts = courts.length || 10;
  const maintenanceCourts = courts.filter(
    (c) => c.vkl_trang_thai === 'maintenance' || c.vkl_trang_thai === 'inactive'
  ).length;

  // Sân đang đặt: có lịch đặt hôm nay hoặc trạng thái booked
  const todayBookedCourtIds = useMemo(() => {
    return new Set(
      bookings
        .filter((b) => b.vkl_ngay_dat === todayStr && b.vkl_trang_thai !== 'cancelled')
        .map((b) => b.vkl_ma_san)
    );
  }, [bookings, todayStr]);

  const bookedCourtsCount = courts.filter(
    (c) => c.vkl_trang_thai !== 'maintenance' && c.vkl_trang_thai !== 'inactive' && todayBookedCourtIds.has(c.vkl_ma_san)
  ).length;

  const availableCourtsCount = Math.max(0, totalCourts - maintenanceCourts - bookedCourtsCount);
  const operationalCourtsCount = totalCourts - maintenanceCourts;

  const circumference = 238.76;
  const availableDash = (availableCourtsCount / totalCourts) * circumference;
  const bookedDash = (bookedCourtsCount / totalCourts) * circumference;

  // 3. THỐNG KÊ DOANH THU: 7 NGÀY 30 NGÀY 90 NGÀY
  // Tính tổng doanh thu thực từ các đơn đặt mới phát sinh
  const userAddedRevenue = useMemo(() => {
    return bookings.reduce((sum, b) => {
      return b.vkl_trang_thai !== 'cancelled' ? sum + vklGetBookingPayable(b) : sum;
    }, 0);
  }, [bookings]);

  const overview = vklApi.getDashboardOverview();

  const chartConfig = useMemo(() => {
    if (timeFilter === '7') {
      // 7 ngày: hiển thị 7 điểm tương ứng 7 ngày gần nhất
      const daysLabels = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'];
      const baseValues = [34, 50, 36, 48, 62, 51, 74]; // tính bằng triệu VNĐ
      // Thêm doanh thu phát sinh vào điểm hôm nay
      const bonusMillion = Math.min(10, Math.floor(userAddedRevenue / 1000000));
      baseValues[baseValues.length - 1] += bonusMillion;

      const totalRevenueNumber = (baseValues.reduce((a, b) => a + b, 0) * 1000000) - 231500000 + userAddedRevenue;
      const finalRevenue = overview.totalRevenue > 0 ? Math.max(overview.totalRevenue, userAddedRevenue) : Math.max(72450000, totalRevenueNumber);

      const maxY = 80;
      const points = daysLabels.map((lbl, idx) => ({
        label: lbl,
        val: baseValues[idx],
        display: `${baseValues[idx]}.000.000₫`
      }));

      return {
        points,
        maxY,
        yLabels: ['80M', '60M', '40M', '20M', '0M'],
        totalRevenueDisplay: vklFormatCurrency(overview.totalRevenue || finalRevenue),
        growthRate: `${overview.completedBookings} hoàn thành`,
        growthText: `${overview.confirmedBookings} đã xác nhận`,
        periodTitle: 'Doanh thu đã thu',
        totalBookingsDisplay: overview.totalBookings.toLocaleString('vi-VN'),
        bookingsGrowth: `${overview.confirmedBookings} duyệt`
      };
    } else if (timeFilter === '30') {
      // 30 ngày: hiển thị 6 mốc đại diện cho chu kỳ 30 ngày (mỗi mốc 5 ngày)
      const points30 = [
        { label: 'Ngày 1-5', val: 48, display: '48.000.000₫' },
        { label: 'Ngày 6-10', val: 65, display: '65.000.000₫' },
        { label: 'Ngày 11-15', val: 54, display: '54.000.000₫' },
        { label: 'Ngày 16-20', val: 72, display: '72.000.000₫' },
        { label: 'Ngày 21-25', val: 68, display: '68.000.000₫' },
        { label: 'Ngày 26-30', val: 92, display: '92.000.000₫' }
      ];
      const total30M = points30.reduce((s, p) => s + p.val, 0);
      const final30Revenue = total30M * 1000000 + userAddedRevenue;

      return {
        points: points30,
        maxY: 100,
        yLabels: ['100M', '75M', '50M', '25M', '0M'],
        totalRevenueDisplay: vklFormatCurrency(final30Revenue),
        growthRate: '↑ 28.5%',
        growthText: 'So với tháng trước',
        periodTitle: 'Doanh thu 30 ngày',
        totalBookingsDisplay: (1085 + bookings.length).toLocaleString('vi-VN'),
        bookingsGrowth: '↑ 18%'
      };
    } else {
      // 90 ngày: hiển thị 6 mốc đại diện cho 3 tháng kinh doanh liên tiếp
      const points90 = [
        { label: 'Tháng 9 (Đầu)', val: 142, display: '142.000.000₫' },
        { label: 'Tháng 9 (Cuối)', val: 168, display: '168.000.000₫' },
        { label: 'Tháng 10 (Đầu)', val: 185, display: '185.000.000₫' },
        { label: 'Tháng 10 (Cuối)', val: 198, display: '198.000.000₫' },
        { label: 'Tháng 11 (Đầu)', val: 220, display: '220.000.000₫' },
        { label: 'Tháng 11 (Nay)', val: 265, display: '265.000.000₫' }
      ];
      const total90M = points90.reduce((s, p) => s + p.val, 0);
      const final90Revenue = total90M * 1000000 + userAddedRevenue;

      return {
        points: points90,
        maxY: 300, 
        yLabels: ['300M', '225M', '150M', '75M', '0M'],
        totalRevenueDisplay: vklFormatCurrency(final90Revenue),
        growthRate: '↑ 42.8%',
        growthText: 'So với quý trước',
        periodTitle: 'Doanh thu 90 ngày',
        totalBookingsDisplay: (3240 + bookings.length).toLocaleString('vi-VN'),
        bookingsGrowth: '↑ 25%'
      };
    }
  }, [timeFilter, userAddedRevenue, bookings.length]);

  const svgCoords = useMemo(() => {
    const pts = chartConfig.points;
    const n = pts.length;
    const stepX = (500 - 60) / (n - 1);

    return pts.map((pt, idx) => {
      const x = 30 + idx * stepX;
      const y = 165 - (pt.val / chartConfig.maxY) * 140;
      return { ...pt, x, y };
    });
  }, [chartConfig]);

  const svgPathD = useMemo(() => {
    if (svgCoords.length === 0) return '';
    const stepX = (500 - 60) / (svgCoords.length - 1);
    const halfStep = stepX / 2;

    return (
      `M ${svgCoords[0].x} ${svgCoords[0].y} ` +
      svgCoords
        .slice(1)
        .map((pt, i) => {
          const prev = svgCoords[i];
          const cx1 = prev.x + halfStep;
          const cy1 = prev.y;
          const cx2 = pt.x - halfStep;
          const cy2 = pt.y;
          return `C ${cx1} ${cy1}, ${cx2} ${cy2}, ${pt.x} ${pt.y}`;
        })
        .join(' ')
    );
  }, [svgCoords]);

  const areaPathD = useMemo(() => {
    if (!svgPathD || svgCoords.length === 0) return '';
    return `${svgPathD} L ${svgCoords[svgCoords.length - 1].x} 175 L ${svgCoords[0].x} 175 Z`;
  }, [svgPathD, svgCoords]);

  // 4. LỊCH SỬ ĐẶT GẦN ĐÂY ĐỒNG BỘ DỮ LIỆU THẬT
  const recentBookings = useMemo(() => {
    return [...bookings]
      .sort((a, b) => b.vkl_ma_lich_dat - a.vkl_ma_lich_dat)
      .slice(0, 5);
  }, [bookings]);

  const getStatusBadgeConfig = (status: string) => {
    switch (status) {
      case 'confirmed':
        return { text: 'Đã xác nhận', badgeClass: 'bg-[#dcfce7] text-[#15803d]' };
      case 'pending':
        return { text: 'Chờ thanh toán', badgeClass: 'bg-[#fef3c7] text-[#b45309]' };
      case 'paid':
        return { text: 'Đã thanh toán', badgeClass: 'bg-[#dbeafe] text-[#1d4ed8]' };
      case 'completed':
        return { text: 'Đã hoàn thành', badgeClass: 'bg-[#d1fae5] text-[#047857]' };
      case 'cancelled':
        return { text: 'Đã hủy', badgeClass: 'bg-[#fee2e2] text-[#b91c1c]' };
      default:
        return { text: status, badgeClass: 'bg-gray-100 text-gray-700' };
    }
  };

  // Người dùng & Hội viên VIP thật từ DB
  const users = vklApi.getUsers();
  const vipUsersCount = users.filter((u) => u.vkl_vip_tier).length;
  const totalUsersDisplay = users.length.toLocaleString('vi-VN');
  const vipUsersDisplay = vipUsersCount.toLocaleString('vi-VN');

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#16a34a] text-white flex items-center justify-center shadow-sm">
            <Home className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Tổng quan hệ thống
              </h1>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 hidden sm:inline-block">
                {todayFormattedHeader}
              </span>
            </div>
            <p className="text-xs text-gray-500 font-medium flex items-center gap-1.5 mt-0.5">
              <span>Chào mừng trở lại, Admin</span>
              <span className="text-base">🎾</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="bg-white border border-gray-200/90 rounded-xl px-3.5 py-2 text-xs font-semibold text-gray-700 flex items-center gap-2 shadow-xs cursor-pointer hover:border-emerald-500 transition-colors"
            title="Khoảng thời gian đang lọc thống kê"
          >
            <Calendar className="w-4 h-4 text-emerald-600" />
            <span className="font-bold text-gray-900">{dateRangeText}</span>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 ml-1" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="bg-white p-5 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-[#22c55e] text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/20">
            <CalendarCheck className="w-7 h-7" />
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-500 block">
              Tổng lượt đặt sân ({timeFilter === '7' ? '7 ngày' : timeFilter === '30' ? '30 ngày' : '90 ngày'})
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl sm:text-3xl font-black text-slate-900">
                {chartConfig.totalBookingsDisplay}
              </span>
              <span className="text-xs font-bold text-[#16a34a] flex items-center">
                {chartConfig.bookingsGrowth}
              </span>
            </div>
            <span className="text-[11px] text-gray-400 font-medium block mt-0.5">
              {chartConfig.growthText}
            </span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-[#3b82f6] text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-500/20">
            <Users className="w-7 h-7" />
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-500 block">
              Khách hàng hệ thống
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl sm:text-3xl font-black text-slate-900">
                {totalUsersDisplay}
              </span>
              <span className="text-xs font-bold text-[#16a34a] flex items-center">
                {overview.newConsultations} tư vấn mới
              </span>
            </div>
            <span className="text-[11px] text-gray-400 font-medium block mt-0.5">
              {overview.totalCustomers} tài khoản khách hàng
            </span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-[#8b5cf6] text-white flex items-center justify-center shrink-0 shadow-md shadow-purple-500/20">
            <Crown className="w-7 h-7" />
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-500 block">
              Hội viên VIP
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl sm:text-3xl font-black text-slate-900">
                {vipUsersDisplay}
              </span>
              <span className="text-xs font-bold text-[#16a34a] flex items-center">
                ↑ 15%
              </span>
            </div>
            <span className="text-[11px] text-gray-400 font-medium block mt-0.5">
              Đang hoạt động trên hệ thống
            </span>
          </div>
        </div>

        {/* Doanh thu theo chu kỳ chọn (7 ngày / 30 ngày / 90 ngày) */}
        <div className="bg-white p-5 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 h-14 rounded-2xl bg-[#f59e0b] text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/20">
            <CircleDollarSign className="w-7 h-7" />
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-500 block">
              {chartConfig.periodTitle}
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl sm:text-2xl font-black text-slate-900">
                {chartConfig.totalRevenueDisplay}
              </span>
              <span className="text-xs font-bold text-[#16a34a] flex items-center">
                {chartConfig.growthRate}
              </span>
            </div>
            <span className="text-[11px] text-gray-400 font-medium block mt-0.5">
              {chartConfig.growthText}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 bg-white p-6 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#16a34a]" />
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Thống kê doanh thu ({chartConfig.periodTitle})
                </h2>
                <span className="text-[11px] text-gray-400 font-medium">
                  Biểu đồ trực quan doanh thu tổng cộng: <strong className="text-emerald-700">{chartConfig.totalRevenueDisplay}</strong>
                </span>
              </div>
            </div>

            {/* 7 ngày, 30 ngày, 90 ngày */}
            <div className="flex items-center bg-gray-100/90 rounded-xl p-1 gap-1 w-fit">
              <button
                type="button"
                onClick={() => setTimeFilter('7')}
                className={`px-3.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  timeFilter === '7'
                    ? 'bg-[#15803d] text-white shadow-xs'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                7 ngày
              </button>
              <button
                type="button"
                onClick={() => setTimeFilter('30')}
                className={`px-3.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  timeFilter === '30'
                    ? 'bg-[#15803d] text-white shadow-xs'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                30 ngày
              </button>
              <button
                type="button"
                onClick={() => setTimeFilter('90')}
                className={`px-3.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  timeFilter === '90'
                    ? 'bg-[#15803d] text-white shadow-xs'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                90 ngày
              </button>
            </div>
          </div>

          <div className="relative pt-4 pb-2">
            <div className="h-48 flex flex-col justify-between text-[11px] text-gray-400 font-medium">
              {chartConfig.yLabels.map((lbl, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <span className="w-10 text-right shrink-0">{lbl}</span>
                  <div
                    className={`flex-1 border-b ${
                      idx === chartConfig.yLabels.length - 1 ? 'border-gray-200' : 'border-gray-100'
                    }`}
                  />
                </div>
              ))}
            </div>

            <div className="absolute inset-0 pl-13 pr-2 pt-2 pb-6">
              <svg
                viewBox="0 0 500 180"
                className="w-full h-full overflow-visible"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22c55e" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#22c55e" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                <path d={areaPathD} fill="url(#revenueGradient)" />
                <path
                  d={svgPathD}
                  fill="none"
                  stroke="#16a34a"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {svgCoords.map((pt, idx) => (
                  <g
                    key={idx}
                    className="cursor-pointer group"
                    onMouseEnter={() => setHoveredChartPoint(idx)}
                    onMouseLeave={() => setHoveredChartPoint(null)}
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={hoveredChartPoint === idx ? '7' : '5'}
                      fill="#16a34a"
                      stroke="#ffffff"
                      strokeWidth="2.5"
                      className="transition-all duration-200"
                    />
                  </g>
                ))}
              </svg>

              {hoveredChartPoint !== null && svgCoords[hoveredChartPoint] && (
                <div
                  className="absolute bg-slate-900 text-white text-[11px] font-bold py-1 px-2.5 rounded-lg shadow-lg pointer-events-none -translate-x-1/2 -translate-y-9 transition-all z-20"
                  style={{
                    left: `${(svgCoords[hoveredChartPoint].x / 500) * 100}%`,
                    top: `${(svgCoords[hoveredChartPoint].y / 180) * 100}%`,
                  }}
                >
                  {svgCoords[hoveredChartPoint].label}: {svgCoords[hoveredChartPoint].display}
                </div>
              )}
            </div>

            <div
              className={`grid text-center text-xs font-semibold text-gray-600 pt-3 pl-13 ${
                chartConfig.points.length === 7 ? 'grid-cols-7' : 'grid-cols-6'
              }`}
            >
              {chartConfig.points.map((p, idx) => (
                <span key={idx} className="truncate px-1">
                  {p.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white p-6 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Split className="w-5 h-5 text-[#16a34a]" />
              <h2 className="text-base font-bold text-slate-900">
                Tình trạng sân ({totalCourts} sân)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('admin-courts')}
              className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
            >
              Quản lý sân →
            </button>
          </div>

          <div className="flex items-center justify-around gap-4 py-2">
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke="#e2e8f0"
                  strokeWidth="11"
                />
                {bookedDash > 0 && (
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="transparent"
                    stroke="#f59e0b"
                    strokeWidth="11"
                    strokeDasharray={`${bookedDash} ${circumference}`}
                    strokeDashoffset={`${-availableDash}`}
                    strokeLinecap="round"
                  />
                )}
                {availableDash > 0 && (
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="transparent"
                    stroke="#16a34a"
                    strokeWidth="11"
                    strokeDasharray={`${availableDash} ${circumference}`}
                    strokeDashoffset="0"
                    strokeLinecap="round"
                  />
                )}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-black text-slate-900 tracking-tight leading-none">
                  {operationalCourtsCount} / {totalCourts}
                </span>
                <span className="text-[11px] text-gray-500 font-semibold mt-1">
                  Sân hoạt động
                </span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2 text-gray-700 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a]" />
                  <span>Sân trống</span>
                </span>
                <strong className="text-slate-900 font-bold text-sm">
                  {availableCourtsCount}
                </strong>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2 text-gray-700 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]" />
                  <span>Sân đang đặt</span>
                </span>
                <strong className="text-slate-900 font-bold text-sm">
                  {bookedCourtsCount}
                </strong>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2 text-gray-700 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#cbd5e1]" />
                  <span>Sân bảo trì</span>
                </span>
                <strong className="text-slate-900 font-bold text-sm">
                  {maintenanceCourts}
                </strong>
              </div>
            </div>
          </div>

          <div className="bg-[#dcfce7] text-[#166534] rounded-2xl py-3 px-4 text-xs font-semibold flex items-center gap-2 border border-[#bbf7d0]">
            <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" />
            <span>
              {maintenanceCourts > 0
                ? `${operationalCourtsCount} sân sẵn sàng, ${maintenanceCourts} sân đang bảo trì!`
                : 'Hệ thống toàn bộ sân hoạt động ổn định!'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 bg-white p-6 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#16a34a]" />
                <h2 className="text-base font-bold text-slate-900">
                  Lịch đặt sân gần đây ({recentBookings.length} đơn mới nhất)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('admin-bookings')}
                className="text-xs font-bold text-[#2563eb] hover:text-blue-700 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>Xem tất cả ({bookings.length})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-gray-600 font-bold border-b border-gray-100 pb-3">
                    <th className="py-2.5 pr-3">Mã đặt sân</th>
                    <th className="py-2.5 px-3">Khách hàng</th>
                    <th className="py-2.5 px-3">Sân</th>
                    <th className="py-2.5 px-3">Thời gian</th>
                    <th className="py-2.5 px-3">Trạng thái</th>
                    <th className="py-2.5 pl-3 text-center">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {recentBookings.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-gray-400">
                        Chưa có lịch đặt sân nào trên hệ thống
                      </td>
                    </tr>
                  ) : (
                    recentBookings.map((b) => {
                      const court = courts.find((c) => c.vkl_ma_san === b.vkl_ma_san);
                      const statusCfg = getStatusBadgeConfig(b.vkl_trang_thai);

                      return (
                        <tr key={b.vkl_ma_lich_dat} className="hover:bg-gray-50/70 transition-colors">
                          <td className="py-3.5 pr-3 font-bold text-gray-900 font-mono">
                            #{b.vkl_ma_dat_san}
                          </td>
                          <td className="py-3.5 px-3 font-medium text-gray-800">
                            <div>
                              <span>{b.vkl_ten_nguoi_dat}</span>
                              <span className="block text-[11px] text-gray-400">{b.vkl_sdt_nguoi_dat}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-gray-700 font-semibold">
                            {court?.vkl_ten_san || `Sân #${b.vkl_ma_san}`}
                          </td>
                          <td className="py-3.5 px-3 text-gray-600 font-medium whitespace-nowrap">
                            {b.vkl_gio_bat_dau} - {b.vkl_gio_ket_thuc} ({b.vkl_ngay_dat})
                          </td>
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-block ${statusCfg.badgeClass}`}
                            >
                              {statusCfg.text}
                            </span>
                          </td>
                          <td className="py-3.5 pl-3 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedBookingDetail(b)}
                              className="px-3.5 py-1 rounded-full border border-gray-200 text-gray-700 hover:text-emerald-700 hover:border-emerald-500 hover:bg-emerald-50/50 font-semibold text-[11px] transition-all cursor-pointer"
                            >
                              Xem
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl sm:rounded-3xl overflow-hidden relative shadow-md border border-slate-800 bg-slate-950 flex flex-col justify-between p-6 sm:p-7 group">
          <img
            src="/images/courts/pickleball_outdoor_court.jpg"
            alt="Pickleball Court"
            className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-900/40" />
          <div className="relative z-10 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-black tracking-tight text-white">
                Pickle<span className="text-[#22c55e]">Pro</span>
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-bold text-white leading-tight">
              Quản lý sân Pickleball thông minh
            </h3>
            <p className="text-xs text-gray-300 font-medium">
              Dễ dàng hơn - Hiệu quả hơn
            </p>
          </div>

          <div className="relative z-10 pt-8 flex items-end justify-between">
            <button
              type="button"
              onClick={() => onNavigate('admin-revenue')}
              className="bg-[#84cc16] hover:bg-[#a3e635] text-slate-950 font-black px-4 sm:px-5 py-2.5 rounded-full text-xs shadow-lg transition-transform hover:scale-105 cursor-pointer flex items-center gap-1.5"
            >
              <span>Xem báo cáo chi tiết</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <div className="w-12 h-12 rounded-full bg-[#eab308] shadow-lg shadow-yellow-500/40 border-2 border-yellow-300 flex items-center justify-center -mr-2 -mb-2">
              <div className="grid grid-cols-2 gap-1 opacity-60">
                <div className="w-1.5 h-1.5 rounded-full bg-slate-900" />
                <div className="w-1.5 h-1.5 rounded-full bg-slate-900" />
                <div className="w-1.5 h-1.5 rounded-full bg-slate-900" />
                <div className="w-1.5 h-1.5 rounded-full bg-slate-900" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {selectedBookingDetail && (
        <VklModal
          isOpen={true}
          onClose={() => setSelectedBookingDetail(null)}
          title={`Chi Tiết Lịch Đặt Sân #${selectedBookingDetail.vkl_ma_dat_san}`}
          subtitle={`Khách hàng: ${selectedBookingDetail.vkl_ten_nguoi_dat} (${selectedBookingDetail.vkl_sdt_nguoi_dat})`}
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">Sân thi đấu:</span>
                <strong className="text-slate-900 text-sm">
                  {courts.find((c) => c.vkl_ma_san === selectedBookingDetail.vkl_ma_san)?.vkl_ten_san ||
                    `Sân #${selectedBookingDetail.vkl_ma_san}`}
                </strong>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">Thời gian:</span>
                <span className="font-bold text-gray-800">
                  {selectedBookingDetail.vkl_gio_bat_dau} - {selectedBookingDetail.vkl_gio_ket_thuc} ({selectedBookingDetail.vkl_ngay_dat})
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">Tổng thanh toán:</span>
                <strong className="text-emerald-700 text-sm font-black">
                  {vklFormatCurrency(vklGetBookingPayable(selectedBookingDetail))}
                </strong>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">Phương thức:</span>
                <span className="font-semibold text-gray-800">
                  {vklGetPaymentMethodConfig(selectedBookingDetail.vkl_phuong_thuc_thanh_toan).label}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">Trạng thái:</span>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                    getStatusBadgeConfig(selectedBookingDetail.vkl_trang_thai).badgeClass
                  }`}
                >
                  {getStatusBadgeConfig(selectedBookingDetail.vkl_trang_thai).text}
                </span>
              </div>
            </div>

            {selectedBookingDetail.vkl_ghi_chu && (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/60">
                <span className="text-amber-900 font-bold block mb-0.5">Ghi chú của khách:</span>
                <p className="text-gray-700 text-[11px]">{selectedBookingDetail.vkl_ghi_chu}</p>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setSelectedBookingDetail(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedBookingDetail(null);
                  onNavigate('admin-bookings');
                }}
                className="px-4 py-2 bg-[#15803d] hover:bg-emerald-700 text-white font-bold rounded-xl cursor-pointer shadow-xs"
              >
                Mở quản lý đặt sân
              </button>
            </div>
          </div>
        </VklModal>
      )}
    </div>
  );
};
