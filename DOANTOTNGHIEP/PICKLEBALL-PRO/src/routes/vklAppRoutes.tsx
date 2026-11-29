import React, { useState } from 'react';
import { useVklAuth } from '../contexts/vklAuthContext';
import { useVklBooking } from '../contexts/vklBookingContext';

// Layout components
import { VklHeader } from '../components/layout/vklHeader';
import { VklFooter } from '../components/layout/vklFooter';
import { VklSidebar } from '../components/layout/vklSidebar';
import { VklAdminTopBar } from '../components/layout/vklAdminTopBar';

// Customer Pages
import { VklHomePage } from '../pages/customer/vklHomePage';
import { VklCourtListPage } from '../pages/customer/vklCourtListPage';
import { VklCourtDetailPage } from '../pages/customer/vklCourtDetailPage';
import { VklVipPage } from '../pages/customer/vklVipPage';
import { VklMyBookingsPage } from '../pages/customer/vklMyBookingsPage';
import { VklBookingDetailPage } from '../pages/customer/vklBookingDetailPage';
import { VklProfilePage } from '../pages/customer/vklProfilePage';
import { VklCoursesPage } from '../pages/customer/vklCoursesPage';
import { VklHighlightsPage } from '../pages/customer/vklHighlightsPage';
import { VklMonthlyVouchersPage } from '../pages/customer/vklMonthlyVouchersPage';
import { VklConsultationHistoryPage } from '../pages/customer/vklConsultationHistoryPage';
import { VklBottomNavigation } from '../components/layout/vklBottomNavigation';

// Visual Booking Grid
import { VklVisualTimelineGrid } from '../components/booking/vklVisualTimelineGrid';
import { VklPaymentModal } from '../components/booking/vklPaymentModal';
import { VklConsultationModal } from '../components/consultation/vklConsultationModal';
import { VklConsultationSuccessModal } from '../components/consultation/vklConsultationSuccessModal';

// Auth Pages
import { VklLoginPage } from '../pages/auth/vklLoginPage';
import { VklRegisterPage } from '../pages/auth/vklRegisterPage';
import { VklForgotPasswordPage } from '../pages/auth/vklForgotPasswordPage';

// Admin Pages
import { VklDashboardPage } from '../pages/admin/vklDashboardPage';
import { VklCourtManagementPage } from '../pages/admin/vklCourtManagementPage';
import { VklBookingManagementPage } from '../pages/admin/vklBookingManagementPage';
import { VklConsultationManagementPage } from '../pages/admin/vklConsultationManagementPage';
import { VklUserManagementPage } from '../pages/admin/vklUserManagementPage';
import { VklVipManagementPage } from '../pages/admin/vklVipManagementPage';
import { VklNotesManagementPage } from '../pages/admin/vklNotesManagementPage';
import { VklRevenuePage } from '../pages/admin/vklRevenuePage';
import { VklSettingsPage } from '../pages/admin/vklSettingsPage';

import { VklSan, VklTuVan, VklBookingSlotItem } from '../types/vkltypes';
import { vklCalculateSlotPricing, vklGetBookingPayable } from '../utils/vklhelpers';

export const VklAppRoutes: React.FC = () => {
  const { currentUser, isAdmin } = useVklAuth();
  const { courts, bookings, pricing, refreshData } = useVklBooking();

  // Navigation State
  const [currentView, setCurrentView] = useState<string>('home');
  const [viewParam, setViewParam] = useState<any>(null);
  const [adminSidebarOpen, setAdminSidebarOpen] = useState(true);

  // Date for booking (Local time format)
  const getLocalDateStr = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const [bookingDate, setBookingDate] = useState<string>(getLocalDateStr);

  // Payment Modal State
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [bookingSlotData, setBookingSlotData] = useState<{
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
  } | null>(null);

  // Consultation Modal State
  const [consultationModalOpen, setConsultationModalOpen] = useState(false);
  const [consultationSuccessModalOpen, setConsultationSuccessModalOpen] = useState(false);
  const [submittedConsultation, setSubmittedConsultation] = useState<VklTuVan | null>(null);

  const navigate = (view: string, param?: any) => {
    setCurrentView(view);
    setViewParam(param ?? null);
    if (view === 'booking-visual' && param?.targetDate) {
      setBookingDate(param.targetDate);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Trigger booking flow from court card / list / banner
  const handleSelectCourtForBooking = (
    court: VklSan,
    date?: string,
    time?: string,
    options?: { promoCode?: string; note?: string; isCompetition?: boolean; gift?: string }
  ) => {
    const startHour = time || '08:00';
    const endH = Math.min(22, parseInt(startHour.split(':')[0], 10) + 2);
    const endHour = `${String(endH).padStart(2, '0')}:00`;
    const targetDate = date || bookingDate;
    const slotPricing = vklCalculateSlotPricing(targetDate, startHour, endHour, pricing);

    setBookingSlotData({
      courtId: court.vkl_ma_san,
      courtName: court.vkl_ten_san,
      date: targetDate,
      startTime: startHour,
      endTime: endHour,
      pricePerHour: slotPricing.averageRate || 70000,
      totalHours: slotPricing.totalHours || 2,
      promoCode: options?.promoCode,
      note: options?.note,
      isCompetition: options?.isCompetition,
      gift: options?.gift
    });
    setPaymentModalOpen(true);
  };

  // Đặt nhiều sân cùng lúc từ danh sách sân
  const handleSelectMultipleCourtsForBooking = (selectedCourts: VklSan[]) => {
    if (!selectedCourts || selectedCourts.length === 0) return;
    if (selectedCourts.length === 1) {
      handleSelectCourtForBooking(selectedCourts[0]);
      return;
    }
    const startHour = '08:00';
    const endHour = '10:00';
    const targetDate = bookingDate;
    const slotPricing = vklCalculateSlotPricing(targetDate, startHour, endHour, pricing);
    const items: VklBookingSlotItem[] = selectedCourts.map(c => ({
      courtId: c.vkl_ma_san,
      courtName: c.vkl_ten_san,
      startTime: startHour,
      endTime: endHour,
      totalHours: slotPricing.totalHours || 2,
      pricePerHour: slotPricing.averageRate || 70000
    }));

    setBookingSlotData({
      courtId: selectedCourts[0].vkl_ma_san,
      courtName: `${selectedCourts.length} sân (${selectedCourts.map(c => c.vkl_ten_san).join(', ')})`,
      date: targetDate,
      startTime: startHour,
      endTime: endHour,
      pricePerHour: slotPricing.averageRate || 70000,
      totalHours: items.reduce((s, it) => s + it.totalHours, 0),
      items
    });
    setPaymentModalOpen(true);
  };

  // Trigger from Visual Timeline Grid
  const handleProceedFromTimeline = (slot: {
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
    items?: VklBookingSlotItem[];
  }) => {
    setBookingSlotData(slot);
    setPaymentModalOpen(true);
  };

  // On successful booking (1 hoặc nhiều sân)
  const handleBookingSuccess = (bookingOrList: any) => {
    refreshData();
    setPaymentModalOpen(false);
    if (Array.isArray(bookingOrList) && bookingOrList.length > 0) {
      navigate('booking-detail', {
        primaryId: bookingOrList[0].vkl_ma_lich_dat,
        bookingIds: bookingOrList.map((b: any) => b.vkl_ma_lich_dat)
      });
    } else if (bookingOrList?.vkl_ma_lich_dat) {
      navigate('booking-detail', bookingOrList.vkl_ma_lich_dat);
    }
  };

  const isAdminView = currentView.startsWith('admin-');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-emerald-500 selection:text-white">
      {isAdminView ? (
        // Admin Layout with Sidebar + Admin TopBar matching mockup
        <div className="flex min-h-screen bg-[#f8fafc]">
          <VklSidebar
            currentView={currentView}
            onNavigate={navigate}
            isOpen={adminSidebarOpen}
            onClose={() => setAdminSidebarOpen(false)}
          />
          <div className="flex-1 flex flex-col min-w-0">
            <VklAdminTopBar
              onToggleSidebar={() => setAdminSidebarOpen(!adminSidebarOpen)}
              onNavigate={navigate}
            />
            <main className="flex-1 overflow-y-auto">
              {currentView === 'admin-dashboard' && <VklDashboardPage onNavigate={navigate} />}
              {currentView === 'admin-courts' && <VklCourtManagementPage />}
              {currentView === 'admin-bookings' && <VklBookingManagementPage />}
              {currentView === 'admin-consultations' && <VklConsultationManagementPage />}
              {currentView === 'admin-users' && <VklUserManagementPage />}
              {currentView === 'admin-vip' && <VklVipManagementPage />}
              {currentView === 'admin-notes' && <VklNotesManagementPage />}
              {currentView === 'admin-revenue' && <VklRevenuePage />}
              {currentView === 'admin-settings' && <VklSettingsPage />}
            </main>
          </div>
        </div>
      ) : (
        // Customer & Auth Layout with Header & Footer
        <>
          <VklHeader currentView={currentView} onNavigate={navigate} />

          <main className="flex-1">
            {/* 1. Home */}
            {currentView === 'home' && (
              <VklHomePage
                onNavigate={navigate}
                onSelectCourtForBooking={handleSelectCourtForBooking}
              />
            )}

            {/* 2. Court List */}
            {currentView === 'court-list' && (
              <VklCourtListPage
                onNavigate={navigate}
                onSelectCourtForBooking={handleSelectCourtForBooking}
                onSelectMultipleCourtsForBooking={handleSelectMultipleCourtsForBooking}
              />
            )}

            {/* 3. Court Detail */}
            {currentView === 'court-detail' && (
              <VklCourtDetailPage
                courtId={Number(viewParam) || 1}
                onNavigate={navigate}
                onBookCourt={handleSelectCourtForBooking}
              />
            )}

            {/* 4. Visual Timeline Booking (According to last image) */}
            {currentView === 'booking-visual' && (
              <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
                <div className="text-center max-w-xl mx-auto space-y-2">
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full uppercase tracking-wider">
                    Lịch Đặt Thông Minh Theo Khung Giờ
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                    Bảng Giờ Trực Quan 10 Sân PicklePro
                  </h1>
                  <p className="text-xs text-gray-500">
                    Bấm chọn nhiều ô trắng trên một hoặc nhiều sân mong muốn cùng lúc, sau đó bấm <strong>TIẾP THEO</strong> để thanh toán.
                  </p>
                </div>

                <VklVisualTimelineGrid
                  courts={courts}
                  bookings={bookings}
                  selectedDate={bookingDate}
                  onDateChange={setBookingDate}
                  campaignParams={viewParam}
                  onProceedToBook={handleProceedFromTimeline}
                  onViewPriceTable={() => navigate('court-list')}
                  onOpenVouchers={() => navigate('monthly-vouchers')}
                />
              </div>
            )}

            {/* 5. VIP Membership Page with Weekly and Monthly privileges */}
            {currentView === 'vip' && <VklVipPage onNavigate={navigate} />}

            {/* 6. My Bookings */}
            {currentView === 'my-bookings' && (
              <VklMyBookingsPage
                onNavigate={navigate}
                onViewBookingDetail={(id) => navigate('booking-detail', id)}
                onPayBooking={(id) => {
                  const b = bookings.find(item => item.vkl_ma_lich_dat === id);
                  const court = courts.find(c => c.vkl_ma_san === b?.vkl_ma_san);
                  if (b && court) {
                    setBookingSlotData({
                      courtId: b.vkl_ma_san,
                      courtName: court.vkl_ten_san,
                      date: b.vkl_ngay_dat,
                      startTime: b.vkl_gio_bat_dau.slice(0, 5),
                      endTime: b.vkl_gio_ket_thuc.slice(0, 5),
                      pricePerHour: b.vkl_gia_moi_gio,
                      totalHours: b.vkl_tong_gio,
                      note: b.vkl_ghi_chu || undefined,
                      existingBookingId: b.vkl_ma_lich_dat,
                      existingBookingCode: b.vkl_ma_dat_san,
                      existingPayableAmount: vklGetBookingPayable(b)
                    });
                    setPaymentModalOpen(true);
                  }
                }}
              />
            )}

            {/* 7. Booking Detail & Success Ticket */}
            {currentView === 'booking-detail' && (
              <VklBookingDetailPage
                bookingId={typeof viewParam === 'object' && viewParam?.primaryId ? Number(viewParam.primaryId) : (Number(viewParam) || 1)}
                bookingIds={typeof viewParam === 'object' && Array.isArray(viewParam?.bookingIds) ? viewParam.bookingIds : undefined}
                onNavigate={navigate}
              />
            )}

            {/* 8. User Profile */}
            {currentView === 'profile' && <VklProfilePage onNavigate={navigate} />}

            {/* 9. Courses / Explore (Matching Image 1) */}
            {currentView === 'courses' && (
              <VklCoursesPage
                onNavigate={navigate}
                onSelectCourtForBooking={handleSelectCourtForBooking}
              />
            )}

            {/* 10. Highlights / Hot Promotions (Matching Image 2) */}
            {currentView === 'highlights' && (
              <VklHighlightsPage
                onNavigate={navigate}
                onSelectCourtForBooking={handleSelectCourtForBooking}
              />
            )}

            {/* 11. Săn Voucher Hàng Tháng & Đặc quyền VIP */}
            {(currentView === 'monthly-vouchers' || currentView === 'san-voucher') && (
              <VklMonthlyVouchersPage
                onNavigate={navigate}
                onApplyVoucherToBooking={(code) => {
                  navigate('booking-visual', { promoCode: code });
                }}
              />
            )}

            {/* 12. Consultation History (Quy trình đặt lịch tư vấn và trị liệu thể thao) */}
            {currentView === 'consultation-history' && (
              <VklConsultationHistoryPage
                onNavigate={navigate}
                onOpenBookingModal={() => setConsultationModalOpen(true)}
              />
            )}

            {/* Auth: Login */}
            {currentView === 'login' && (
              <VklLoginPage onNavigate={navigate} prefill={viewParam} />
            )}

            {/* Auth: Register */}
            {currentView === 'register' && <VklRegisterPage onNavigate={navigate} />}

            {/* Auth: Forgot Password */}
            {currentView === 'forgot-password' && (
              <VklForgotPasswordPage onNavigate={navigate} />
            )}
          </main>

          <VklFooter onNavigate={navigate} />

          {/* Mobile Bottom Navigation Bar Matching Images 1 & 2 */}
          <VklBottomNavigation currentView={currentView} onNavigate={navigate} />
        </>
      )}

      {/* Global Payment & Confirmation Modal (Online VietQR & At-Court Payment) */}
      {paymentModalOpen && (
        <VklPaymentModal
          isOpen={true}
          onClose={() => setPaymentModalOpen(false)}
          bookingData={bookingSlotData}
          onSuccess={handleBookingSuccess}
        />
      )}

      {/* Global Consultation Booking & Confirmation Modals */}
      <VklConsultationModal
        isOpen={consultationModalOpen}
        onClose={() => setConsultationModalOpen(false)}
        initialService="Trung tâm phục hồi & trị liệu thể thao Myrehab Matsuoka"
        initialPromoCode="MYREHAB"
        onSuccess={(consultation) => {
          setSubmittedConsultation(consultation);
          setConsultationSuccessModalOpen(true);
        }}
      />

      <VklConsultationSuccessModal
        isOpen={consultationSuccessModalOpen}
        onClose={() => setConsultationSuccessModalOpen(false)}
        consultation={submittedConsultation}
        onViewHistory={() => navigate('consultation-history')}
      />
    </div>
  );
};
