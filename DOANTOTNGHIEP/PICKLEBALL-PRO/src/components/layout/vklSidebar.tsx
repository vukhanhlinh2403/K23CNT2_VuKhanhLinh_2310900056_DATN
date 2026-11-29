import React from 'react';
import {
  LayoutGrid,
  Calendar,
  CalendarCheck,
  Users,
  Crown,
  FileText,
  BarChart3,
  Settings,
  ChevronRight,
  LogOut,
  X,
  Stethoscope
} from 'lucide-react';
import { useVklAuth } from '../../contexts/vklAuthContext';

interface VklSidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  isOpen?: boolean;
  onClose?: () => void;
}

export const VklSidebar: React.FC<VklSidebarProps> = ({
  currentView,
  onNavigate,
  isOpen = true,
  onClose
}) => {
  const { logout } = useVklAuth();

  const menuItems = [
    { id: 'admin-dashboard', label: 'Tổng quan', icon: LayoutGrid },
    { id: 'admin-courts', label: 'Quản lý sân', icon: Calendar },
    { id: 'admin-bookings', label: 'Quản lý đặt sân', icon: CalendarCheck },
    { id: 'admin-consultations', label: 'Quản lý lịch tư vấn', icon: Stethoscope },
    { id: 'admin-users', label: 'Quản lý người dùng', icon: Users },
    { id: 'admin-vip', label: 'Quản lý hội viên VIP', icon: Crown, iconColor: 'text-amber-400' },
    { id: 'admin-notes', label: 'Lịch sử & Bảo trì', icon: FileText },
    { id: 'admin-revenue', label: 'Báo cáo & Thống kê', icon: BarChart3 },
    { id: 'admin-settings', label: 'Cài đặt hệ thống', icon: Settings },
  ];

  const handleItemClick = (id: string) => {
    onNavigate(id);
    if (onClose) onClose();
  };

  const handleLogout = () => {
    logout();
    onNavigate('home');
    if (onClose) onClose();
  };

  return (
    <>
      {isOpen && onClose && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-[#062117] text-white flex flex-col justify-between shrink-0 transition-all duration-300 ease-in-out border-r border-[#0d3426] ${
          isOpen
            ? 'w-64 translate-x-0 opacity-100 overflow-y-auto'
            : '-translate-x-full lg:translate-x-0 lg:w-0 lg:border-r-0 lg:opacity-0 overflow-hidden pointer-events-none'
        }`}
      >
        <div>
          <div className="px-6 py-6 border-b border-[#0f3b2c] flex items-center justify-between">
            <div
              onClick={() => handleItemClick('admin-dashboard')}
              className="flex items-center gap-3 cursor-pointer group select-none"
            >
              <div className="w-10 h-10 flex items-center justify-center">
                <svg
                  viewBox="0 0 48 48"
                  className="w-9 h-9 drop-shadow-md group-hover:scale-105 transition-transform"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <rect
                    x="12"
                    y="6"
                    width="24"
                    height="28"
                    rx="12"
                    fill="#84cc16"
                    stroke="#a3e635"
                    strokeWidth="1.5"
                  />
                  <circle cx="20" cy="14" r="2" fill="#062117" opacity="0.8" />
                  <circle cx="28" cy="14" r="2" fill="#062117" opacity="0.8" />
                  <circle cx="24" cy="20" r="2" fill="#062117" opacity="0.8" />
                  <circle cx="20" cy="26" r="2" fill="#062117" opacity="0.8" />
                  <circle cx="28" cy="26" r="2" fill="#062117" opacity="0.8" />
                  <rect x="22" y="33" width="4" height="11" rx="2" fill="#0f172a" stroke="#475569" strokeWidth="1" />
                  <rect x="21" y="42" width="6" height="2" rx="1" fill="#334155" />
                </svg>
              </div>

              <div>
                <span className="text-xl font-black tracking-tight text-white">
                  Pickle<span className="text-[#22c55e]">Pro</span>
                </span>
              </div>
            </div>

            {onClose && (
              <button
                onClick={onClose}
                className="lg:hidden p-1.5 rounded-lg text-emerald-400 hover:text-white hover:bg-emerald-900/50"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          <nav className="p-3.5 space-y-1 mt-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer group ${
                    isActive
                      ? 'bg-[#15803d] text-white shadow-md font-bold'
                      : 'text-[#94a3b8] hover:text-white hover:bg-[#0c3123]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-colors ${
                        isActive
                          ? 'text-white'
                          : item.iconColor || 'text-[#94a3b8] group-hover:text-white'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {!isActive && (
                    <ChevronRight className="w-3.5 h-3.5 text-[#475569] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#0f3b2c] relative">
          <div className="absolute -bottom-10 -left-10 w-44 h-44 pointer-events-none select-none opacity-[0.07]">
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="50" cy="50" r="46" stroke="#22c55e" strokeWidth="8" />
              <circle cx="50" cy="24" r="6" fill="#22c55e" />
              <circle cx="50" cy="76" r="6" fill="#22c55e" />
              <circle cx="24" cy="50" r="6" fill="#22c55e" />
              <circle cx="76" cy="50" r="6" fill="#22c55e" />
              <circle cx="33" cy="33" r="6" fill="#22c55e" />
              <circle cx="67" cy="33" r="6" fill="#22c55e" />
              <circle cx="33" cy="67" r="6" fill="#22c55e" />
              <circle cx="67" cy="67" r="6" fill="#22c55e" />
              <circle cx="50" cy="50" r="7" fill="#22c55e" />
            </svg>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-[#94a3b8] hover:text-white hover:bg-[#0c3123] rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer relative z-10"
          >
            <LogOut className="w-4 h-4 text-[#94a3b8]" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>
    </>
  );
};
