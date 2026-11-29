  import React, { useState, useEffect, useRef } from 'react';
  import {
    Menu,
    Search,
    Bell,
    ChevronDown,
    LogOut,
    Shield,
    Clock,
    ExternalLink,
    Calendar,
    X,
    CreditCard,
    Crown,
    Info,
    MapPin,
    Trash2,
    CheckCheck,
    Stethoscope
  } from 'lucide-react';
  import { useVklAuth } from '../../contexts/vklAuthContext';
  import { vklApi } from '../../services/vklapi';
  import { VklAdminNotification, VklLichDatSan } from '../../types/vkltypes';
  import {
    vklFormatCurrency,
    vklGetBookingPayable,
    vklNormalizePaymentMethod
  } from '../../utils/vklhelpers';
  import { VklModal } from '../common/vklModal';

  interface VklAdminTopBarProps {
    onToggleSidebar?: () => void;
    onNavigate: (view: string, param?: any) => void;
  }

  export const VklAdminTopBar: React.FC<VklAdminTopBarProps> = ({
    onToggleSidebar,
    onNavigate
  }) => {
    const { currentUser, logout } = useVklAuth();

    const [searchTerm, setSearchTerm] = useState('');
    const [searchFocused, setSearchFocused] = useState(false);
    const searchContainerRef = useRef<HTMLDivElement>(null);

    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);

    const [notifications, setNotifications] = useState<VklAdminNotification[]>(() =>
      vklApi.getNotifications()
    );

    const [selectedBooking, setSelectedBooking] = useState<VklLichDatSan | null>(null);
    useEffect(() => {
      const handleUpdate = () => {
        setNotifications(vklApi.getNotifications());
      };

      window.addEventListener('picklepro_new_notification', handleUpdate);
      window.addEventListener('picklepro_notifications_updated', handleUpdate);

      return () => {
        window.removeEventListener('picklepro_new_notification', handleUpdate);
        window.removeEventListener('picklepro_notifications_updated', handleUpdate);
      };
    }, []);
    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (
          searchContainerRef.current &&
          !searchContainerRef.current.contains(event.target as Node)
        ) {
          setSearchFocused(false);
        }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const unreadCount = notifications.filter((n) => n.isUnread).length;
    const courts = vklApi.getCourts();
    const allBookings = vklApi.getBookings();

    const searchResults = searchTerm.trim()
      ? allBookings.filter((b) => {
          const query = searchTerm.trim().toLowerCase();
          const courtName = courts.find((c) => c.vkl_ma_san === b.vkl_ma_san)?.vkl_ten_san.toLowerCase() || '';
          return (
            b.vkl_ten_nguoi_dat.toLowerCase().includes(query) ||
            b.vkl_sdt_nguoi_dat.includes(query) ||
            `#bk${b.vkl_ma_lich_dat}`.toLowerCase().includes(query) ||
            b.vkl_ma_dat_san.toLowerCase().includes(query) ||
            courtName.includes(query)
          );
        })
      : [];

    const handleNotificationClick = (notif: VklAdminNotification) => {
      vklApi.markNotificationAsRead(notif.id);
      setNotifications(vklApi.getNotifications());
      if (notif.type === 'consultation' || notif.title.toLowerCase().includes('tư vấn')) {
        onNavigate('admin-consultations');
      } else if (notif.bookingId) {
        const found = allBookings.find((b) => b.vkl_ma_lich_dat === notif.bookingId);
        if (found) {
          setSelectedBooking(found);
        } else {
          onNavigate('admin-bookings');
        }
      }
      setNotifOpen(false);
    };

    const handleMarkAllRead = () => {
      vklApi.markAllNotificationsAsRead();
      setNotifications(vklApi.getNotifications());
    };

    const handleClearAll = () => {
      vklApi.clearNotifications();
      setNotifications([]);
    };

    const getStatusBadge = (status: string) => {
      switch (status) {
        case 'confirmed':
          return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Đã xác nhận</span>;
        case 'pending':
          return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">Chờ thanh toán</span>;
        case 'completed':
          return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">Đã hoàn thành</span>;
        case 'cancelled':
          return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">Đã hủy</span>;
        default:
          return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-gray-100 text-gray-700">{status}</span>;
      }
    };

    const getPaymentBadge = (b: VklLichDatSan) => {
      const isPaid = b.vkl_trang_thai_thanh_toan === 'paid';
      const normMethod = vklNormalizePaymentMethod(b.vkl_phuong_thuc_thanh_toan);

      return (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              isPaid
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {isPaid ? '✓ Đã thanh toán' : '⏳ Chưa thanh toán'}
          </span>
          <span className="text-[10px] text-gray-500 font-medium">
            ({normMethod === 'cash' ? 'Tại quầy sân' : 'VietQR Trực tuyến'})
          </span>
        </div>
      );
    };

    return (
      <>
        <header className="bg-white border-b border-gray-100 sticky top-0 z-30 px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3 sm:gap-4 flex-1 max-w-xl">
            <button
              type="button"
              onClick={onToggleSidebar}
              className="p-2 rounded-xl text-gray-600 hover:text-emerald-700 hover:bg-gray-100 transition-colors cursor-pointer"
              title="Thu / Mở sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div ref={searchContainerRef} className="relative w-full max-w-md">
              <div className="flex items-center bg-[#f1f5f9] rounded-full px-4 py-2 border border-transparent focus-within:border-emerald-500 focus-within:bg-white transition-all shadow-inner">
                <Search className="w-4 h-4 text-gray-400 mr-2.5 shrink-0" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  placeholder="Tìm kiếm họ tên khách hàng, số điện thoại, mã đặt..."
                  className="bg-transparent text-xs sm:text-sm text-gray-800 placeholder-gray-400 outline-none w-full"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="text-gray-400 hover:text-gray-600 p-0.5 ml-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {searchFocused && searchTerm.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50 animate-in fade-in duration-150 max-h-96 flex flex-col">
                  <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-100 flex items-center justify-between text-xs">
                    <span className="font-bold text-gray-700">
                      Kết quả tìm kiếm ({searchResults.length})
                    </span>
                    <span className="text-[11px] text-gray-400">
                      Khách hàng • Sân & Giờ • Tổng tiền • Trạng thái
                    </span>
                  </div>

                  <div className="divide-y divide-gray-100 overflow-y-auto max-h-80">
                    {searchResults.length === 0 ? (
                      <div className="p-6 text-center text-xs text-gray-500 space-y-1">
                        <p className="font-semibold text-gray-700">
                          Không tìm thấy đơn đặt sân nào phù hợp
                        </p>
                        <p className="text-[11px] text-gray-400">
                          Thử tìm kiếm với họ tên (VD: &quot;Nguyễn Văn A&quot;), số điện thoại hoặc mã đơn.
                        </p>
                      </div>
                    ) : (
                      searchResults.map((b) => {
                        const court = courts.find((c) => c.vkl_ma_san === b.vkl_ma_san);
                        return (
                          <div
                            key={b.vkl_ma_lich_dat}
                            onClick={() => {
                              setSelectedBooking(b);
                              setSearchFocused(false);
                            }}
                            className="p-3.5 hover:bg-emerald-50/50 transition-colors cursor-pointer group text-xs space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-gray-900 group-hover:text-emerald-800 text-sm">
                                  {b.vkl_ten_nguoi_dat}
                                </span>
                                <span className="text-gray-400 font-mono text-[11px]">
                                  ({b.vkl_sdt_nguoi_dat})
                                </span>
                              </div>
                              <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md text-[11px]">
                                #BK{b.vkl_ma_lich_dat}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-gray-600 text-[11px]">
                              <span className="flex items-center gap-1 font-semibold text-gray-800">
                                <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                {court?.vkl_ten_san || `Sân #${b.vkl_ma_san}`}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                {b.vkl_gio_bat_dau} - {b.vkl_gio_ket_thuc}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                {b.vkl_ngay_dat}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-50">
                              <div className="flex items-center gap-2">
                                <span className="font-black text-emerald-700 text-sm">
                                  {vklFormatCurrency(vklGetBookingPayable(b))}
                                </span>
                                {getStatusBadge(b.vkl_trang_thai)}
                              </div>
                              <div>{getPaymentBadge(b)}</div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  setUserMenuOpen(false);
                }}
                className="relative p-2.5 rounded-full text-gray-600 hover:text-emerald-700 hover:bg-gray-100 transition-colors cursor-pointer"
                title="Thông báo hệ thống"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-[#ef4444] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-84 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 py-3 z-50 animate-in fade-in duration-150">
                  <div className="px-4 pb-2.5 border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gray-900">Thông báo hệ thống</span>
                      {unreadCount > 0 && (
                        <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                          {unreadCount} chưa đọc
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-[11px] font-semibold text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
                          title="Đánh dấu đã đọc"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Đã đọc
                        </button>
                      )}
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={handleClearAll}
                          className="text-[11px] font-semibold text-gray-400 hover:text-rose-600 flex items-center gap-1 cursor-pointer"
                          title="Xóa danh sách"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="divide-y divide-gray-50 max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-xs text-gray-400 space-y-1">
                        <Bell className="w-8 h-8 text-gray-300 mx-auto" />
                        <p className="font-semibold text-gray-600">Chưa có thông báo nào</p>
                        <p className="text-[11px]">
                          Khi có khách đặt sân ở trang người dùng, thông báo sẽ hiển thị ngay tại đây.
                        </p>
                      </div>
                    ) : (
                      notifications.map((n) => {
                        return (
                          <div
                            key={n.id}
                            onClick={() => handleNotificationClick(n)}
                            className={`p-3.5 hover:bg-gray-50 transition-colors cursor-pointer text-xs flex gap-3 ${
                              n.isUnread ? 'bg-emerald-50/40' : 'bg-white'
                            }`}
                          >
                            <div className="shrink-0 mt-0.5">
                              {n.type === 'new_booking' && (
                                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                                  <Calendar className="w-4 h-4" />
                                </div>
                              )}
                              {n.type === 'payment' && (
                                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                                  <CreditCard className="w-4 h-4" />
                                </div>
                              )}
                              {n.type === 'vip_registration' && (
                                <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                                  <Crown className="w-4 h-4" />
                                </div>
                              )}
                              {n.type === 'consultation' && (
                                <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
                                  <Stethoscope className="w-4 h-4" />
                                </div>
                              )}
                              {n.type === 'system' && (
                                <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
                                  <Info className="w-4 h-4" />
                                </div>
                              )}
                            </div>

                            <div className="flex-1 space-y-0.5">
                              <div className="flex items-center justify-between">
                                <p className={`font-bold ${n.isUnread ? 'text-gray-900' : 'text-gray-700'}`}>
                                  {n.title}
                                </p>
                                {n.isUnread && (
                                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 ml-2" />
                                )}
                              </div>
                              <p className="text-gray-600 text-[11px] leading-relaxed">
                                {n.desc}
                              </p>
                              <span className="text-[10px] text-gray-400 mt-1 flex items-center gap-1 font-medium">
                                <Clock className="w-3 h-3 text-gray-400" /> {n.time}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(!userMenuOpen);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 p-1 sm:p-1.5 pr-2.5 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <div className="w-9 h-9 rounded-full bg-[#15803d] text-white font-bold text-xs flex items-center justify-center shadow-xs">
                  AD
                </div>
                <span className="text-xs sm:text-sm font-bold text-gray-900 hidden sm:inline">
                  Admin
                </span>
                <ChevronDown className="w-4 h-4 text-gray-500" />
              </button>

              {userMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 animate-in fade-in duration-150"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <div className="px-4 py-2.5 border-b border-gray-100">
                    <p className="text-xs font-bold text-gray-900">Quản trị viên PicklePro</p>
                    <p className="text-[11px] text-gray-500 truncate">admin@picklepro.vn</p>
                  </div>

                  <div className="py-1 text-xs">
                    <button
                      type="button"
                      onClick={() => onNavigate('home')}
                      className="w-full text-left px-4 py-2 hover:bg-emerald-50 text-gray-700 hover:text-emerald-800 flex items-center gap-2 font-medium cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Về trang người dùng</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('admin-settings')}
                      className="w-full text-left px-4 py-2 hover:bg-emerald-50 text-gray-700 hover:text-emerald-800 flex items-center gap-2 font-medium cursor-pointer"
                    >
                      <Shield className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Cài đặt hệ thống</span>
                    </button>
                  </div>

                  <div className="pt-1 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        onNavigate('home');
                      }}
                      className="w-full text-left px-4 py-2 text-rose-600 hover:bg-rose-50 flex items-center gap-2 text-xs font-bold cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {selectedBooking && (
          <VklModal
            isOpen={true}
            onClose={() => setSelectedBooking(null)}
            title={`CHI TIẾT LỊCH ĐẶT SÂN #BK${selectedBooking.vkl_ma_lich_dat}`}
            subtitle={`Khách hàng: ${selectedBooking.vkl_ten_nguoi_dat} • ${selectedBooking.vkl_sdt_nguoi_dat}`}
            maxWidth="md"
          >
            <div className="space-y-4 text-xs">
              <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100 space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Sân đặt:</span>
                  <strong className="text-slate-900">
                    {courts.find((c) => c.vkl_ma_san === selectedBooking.vkl_ma_san)?.vkl_ten_san || `Sân #${selectedBooking.vkl_ma_san}`}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Ngày chơi:</span>
                  <strong className="text-slate-900">{selectedBooking.vkl_ngay_dat}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Thời gian chơi:</span>
                  <strong className="text-emerald-700">
                    {selectedBooking.vkl_gio_bat_dau} - {selectedBooking.vkl_gio_ket_thuc}
                  </strong>
                </div>
                <div className="flex justify-between border-t border-emerald-200/60 pt-2">
                  <span className="text-gray-700 font-bold">Tổng thanh toán:</span>
                  <strong className="text-base font-black text-emerald-800">
                    {vklFormatCurrency(vklGetBookingPayable(selectedBooking))}
                  </strong>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <span className="text-gray-500 block text-[11px]">Trạng thái lịch đặt:</span>
                  <div className="mt-1">{getStatusBadge(selectedBooking.vkl_trang_thai)}</div>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <span className="text-gray-500 block text-[11px]">Thanh toán:</span>
                  <div className="mt-1">{getPaymentBadge(selectedBooking)}</div>
                </div>
              </div>

              {selectedBooking.vkl_ghi_chu && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/60">
                  <span className="text-amber-900 font-bold block mb-0.5">Ghi chú của khách:</span>
                  <p className="text-gray-700 text-[11px]">{selectedBooking.vkl_ghi_chu}</p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedBooking(null)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl font-bold text-gray-700 cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBooking(null);
                    onNavigate('admin-bookings');
                  }}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold cursor-pointer"
                >
                  Tới trang Quản lý đặt sân →
                </button>
              </div>
            </div>
          </VklModal>
        )}
      </>
    );
  };
