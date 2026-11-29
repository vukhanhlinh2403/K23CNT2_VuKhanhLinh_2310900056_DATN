import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Crown,
  Shield,
  User,
  LogOut,
  Menu,
  X,
  CreditCard,
  MapPin,
  ChevronDown,
  BookOpen,
  Flame,
  Gift,
  Stethoscope
} from 'lucide-react';
import { useVklAuth } from '../../contexts/vklAuthContext';
import { VKL_VIP_PACKAGES } from '../../data/vklinitialData';
import { vklApi } from '../../services/vklapi';

interface VklHeaderProps {
  currentView: string;
  onNavigate: (view: string, param?: any) => void;
}

export const VklHeader: React.FC<VklHeaderProps> = ({ currentView, onNavigate }) => {
  const { currentUser, isAuthenticated, isAdmin, logout, switchDemoAccount } = useVklAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [settings, setSettings] = useState(() => vklApi.getSettings());

  useEffect(() => {
    const handleUpdate = () => setSettings(vklApi.getSettings());
    window.addEventListener('picklepro_settings_updated', handleUpdate);
    return () => window.removeEventListener('picklepro_settings_updated', handleUpdate);
  }, []);

  const currentVipPkg = currentUser?.vkl_vip_tier 
    ? VKL_VIP_PACKAGES.find(p => p.id === currentUser.vkl_vip_tier)
    : null;

  const navLinks = [
    { id: 'home', label: 'Trang chủ' },
    { id: 'court-list', label: 'Danh sách sân' },
    { id: 'booking-visual', label: 'Đặt sân trực quan' },
    { id: 'monthly-vouchers', label: 'Săn Voucher', icon: Gift, isGift: true },
    { id: 'courses', label: 'Khóa học', icon: BookOpen },
    { id: 'highlights', label: 'Nổi bật', icon: Flame, isHot: true },
    { id: 'vip', label: 'Đặc quyền VIP', highlight: true },
    { id: 'my-bookings', label: 'Lịch sử đặt', authOnly: true },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-xs">
      <div className="bg-slate-900 text-white text-xs py-1.5 px-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            PicklePro {settings.address} • Mở cửa {settings.openingHours}
          </span>
          <span className="hidden md:inline text-slate-400">|</span>
          <span className="hidden md:flex items-center gap-1 text-slate-300">
            <MapPin className="w-3.5 h-3.5 text-amber-400" /> Hotline đặt sân cố định: <strong className="text-white">{settings.hotline}</strong>
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
        {/* Logo */}
        <div 
          onClick={() => onNavigate('home')} 
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
            <div className="relative">
              <span className="text-2xl font-black tracking-tighter">P</span>
              <span className="absolute -top-1 -right-1.5 w-3 h-3 rounded-full bg-amber-400 border-2 border-white" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xl font-black tracking-tight text-slate-900 group-hover:text-emerald-700 transition-colors">
                Pickle<span className="text-emerald-600">Pro</span>
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                Pickleball
              </span>
            </div>
            <p className="text-[11px] text-gray-500 font-medium">Đặt sân dễ dàng - Thể thao đỉnh cao</p>
          </div>
        </div>

        <nav className="hidden lg:flex items-center gap-1.5">
          {navLinks.map((link) => {
            if (link.authOnly && !isAuthenticated) return null;
            const active = currentView === link.id;
              const LinkIcon = link.icon;
              return (
                <button
                  key={link.id}
                  onClick={() => onNavigate(link.id)}
                  className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-emerald-50 text-emerald-700 font-bold'
                      : 'text-gray-600 hover:text-emerald-700 hover:bg-gray-50'
                  } ${link.highlight ? 'text-amber-700 bg-amber-50/70 border border-amber-200/60 hover:bg-amber-100/70' : ''}`}
                >
                  {link.highlight && <Crown className="w-4 h-4 text-amber-500" />}
                  {LinkIcon && (
                    <LinkIcon
                      className={`w-4 h-4 ${
                        link.isHot
                          ? 'text-rose-500 fill-rose-500'
                          : link.isGift
                          ? 'text-amber-500'
                          : 'text-emerald-600'
                      }`}
                    />
                  )}
                  <span>{link.label}</span>
                  {link.isGift && (
                    <span className="text-[10px] bg-amber-400 text-slate-950 font-black px-1.5 py-0.2 rounded-full leading-none">
                      HOT
                    </span>
                  )}
                  {link.isHot && (
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                  )}
                </button>
              );
          })}
        </nav>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <button
              onClick={() => onNavigate('admin-dashboard')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-amber-400 font-bold text-xs hover:bg-slate-800 transition-all cursor-pointer shadow-sm"
            >
              <Shield className="w-4 h-4" />
              <span>Vào Trang Quản Trị</span>
            </button>
          )}

          {isAuthenticated && currentUser ? (
            <div className="relative">
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-2.5 p-1.5 pr-3 rounded-2xl border border-gray-200 hover:border-emerald-300 hover:bg-gray-50/80 transition-all cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white font-bold flex items-center justify-center text-sm shadow-xs">
                  {currentUser.vkl_ho_ten.charAt(0).toUpperCase()}
                </div>
                <div className="text-left hidden md:block">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-gray-900 max-w-[120px] truncate">
                      {currentUser.vkl_ho_ten}
                    </span>
                    {currentVipPkg && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-amber-400 text-slate-950">
                        VIP
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-gray-500 block">
                    {currentUser.vkl_vai_tro === 'admin' ? 'Quản trị viên' : (currentVipPkg?.badge || 'Khách hàng')}
                  </span>
                </div>
                <ChevronDown className="w-4 h-4 text-gray-400" />
              </button>

              {userDropdownOpen && (
                <div 
                  className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-150"
                  onClick={() => setUserDropdownOpen(false)}
                >
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-sm font-bold text-gray-900">{currentUser.vkl_ho_ten}</p>
                    <p className="text-xs text-gray-500 truncate">{currentUser.vkl_email}</p>
                    <p className="text-xs text-emerald-600 font-medium mt-1">SĐT: {currentUser.vkl_so_dien_thoai}</p>
                    {currentVipPkg ? (
                      <div className="mt-2.5 p-2 bg-gradient-to-r from-amber-50 to-yellow-50 rounded-xl border border-amber-200 text-xs">
                        <div className="flex items-center gap-1 font-bold text-amber-900">
                          <Crown className="w-3.5 h-3.5 text-amber-500" />
                          <span>{currentVipPkg.name}</span>
                        </div>
                        <p className="text-[10px] text-amber-700 mt-0.5">
                          Hạn dùng đến: {currentUser.vkl_vip_expire_date || 'Đang kích hoạt'}
                        </p>
                      </div>
                    ) : (
                      <button
                        onClick={() => onNavigate('vip')}
                        className="mt-2 w-full text-center py-1.5 px-2 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-xs font-bold hover:bg-amber-100 transition-colors"
                      >
                        ⭐ Nâng cấp Thẻ VIP ngay
                      </button>
                    )}
                  </div>

                  <div className="py-1">
                    {isAdmin && (
                      <button
                        onClick={() => onNavigate('admin-dashboard')}
                        className="w-full text-left px-4 py-2 text-xs font-bold text-slate-900 hover:bg-emerald-50 flex items-center gap-2.5 text-amber-600"
                      >
                        <Shield className="w-4 h-4" />
                        Bảng điều khiển Admin
                      </button>
                    )}
                    <button
                      onClick={() => onNavigate('my-bookings')}
                      className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 flex items-center gap-2.5"
                    >
                      <Calendar className="w-4 h-4 text-emerald-600" />
                      Lịch sử đặt sân
                    </button>
                    <button
                      onClick={() => onNavigate('consultation-history')}
                      className="w-full text-left px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2.5"
                    >
                      <Stethoscope className="w-4 h-4 text-emerald-600" />
                      Lịch sử tư vấn thể thao
                    </button>
                    <button
                      onClick={() => onNavigate('profile')}
                      className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 flex items-center gap-2.5"
                    >
                      <User className="w-4 h-4 text-emerald-600" />
                      Thông tin tài khoản
                    </button>
                    <button
                      onClick={() => onNavigate('vip')}
                      className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 flex items-center gap-2.5"
                    >
                      <CreditCard className="w-4 h-4 text-emerald-600" />
                      Thẻ hội viên VIP
                    </button>
                  </div>

                  <div className="pt-1 border-t border-gray-100">
                    <button
                      onClick={logout}
                      className="w-full text-left px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      Đăng xuất
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate('login')}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-gray-700 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
              >
                Đăng nhập
              </button>
              <button
                onClick={() => onNavigate('register')}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all cursor-pointer"
              >
                Đăng ký
              </button>
            </div>
          )}

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-gray-600 hover:text-gray-900 rounded-xl hover:bg-gray-100"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-gray-100 bg-white px-4 pt-3 pb-6 space-y-2">
          {navLinks.map((link) => {
            if (link.authOnly && !isAuthenticated) return null;
            const LinkIcon = link.icon;
            return (
              <button
                key={link.id}
                onClick={() => {
                  onNavigate(link.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between ${
                  currentView === link.id
                    ? 'bg-emerald-50 text-emerald-700 font-bold'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {LinkIcon && <LinkIcon className={`w-4 h-4 ${link.isHot ? 'text-rose-500 fill-rose-500' : 'text-emerald-600'}`} />}
                  <span>{link.label}</span>
                </div>
                {link.highlight && <Crown className="w-4 h-4 text-amber-500" />}
                {link.isGift && <span className="text-[10px] bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full font-black">SĂN MÃ</span>}
                {link.isHot && <span className="text-[10px] bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full font-bold">HOT</span>}
              </button>
            );
          })}
          {isAdmin && (
            <button
              onClick={() => {
                onNavigate('admin-dashboard');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold bg-slate-900 text-amber-400 flex items-center gap-2"
            >
              <Shield className="w-4 h-4" />
              <span>Vào Trang Quản Trị</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
};
