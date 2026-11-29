import React from 'react';
import { Home, MapPin, Compass, Flame, User, BookOpen } from 'lucide-react';
import { useVklAuth } from '../../contexts/vklAuthContext';

interface VklBottomNavigationProps {
  currentView: string;
  onNavigate: (view: string, param?: any) => void;
}

export const VklBottomNavigation: React.FC<VklBottomNavigationProps> = ({
  currentView,
  onNavigate
}) => {
  const { isAuthenticated } = useVklAuth();

  const isHome = currentView === 'home';
  const isMap = currentView === 'court-list';
  const isExplore = currentView === 'courses';
  const isHighlights = currentView === 'highlights';
  const isProfile = currentView === 'profile' || currentView === 'login' || currentView === 'register';

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200/90 shadow-lg px-2 py-1.5 lg:hidden">
      <div className="max-w-md mx-auto flex items-center justify-around relative">
        {/* Trang chủ */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all cursor-pointer ${
            isHome ? 'text-[#0f8a43] font-bold' : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <Home className={`w-5 h-5 ${isHome ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
          <span className="text-[10px] mt-1">Trang chủ</span>
        </button>

        {/* Bản đồ (Danh sách sân) */}
        <button
          type="button"
          onClick={() => onNavigate('court-list')}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all cursor-pointer ${
            isMap ? 'text-[#0f8a43] font-bold' : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <MapPin className={`w-5 h-5 ${isMap ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
          <span className="text-[10px] mt-1">Bản đồ</span>
        </button>

        {/* Khám phá */}
        <div className="-mt-6">
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className={`w-14 h-14 rounded-full flex flex-col items-center justify-center shadow-xl transition-transform hover:scale-105 active:scale-95 cursor-pointer border-4 border-white ${
              isExplore
                ? 'bg-[#0f8a43] text-white ring-2 ring-emerald-400'
                : 'bg-[#15803d] text-white hover:bg-emerald-700'
            }`}
            title="Khám phá khóa học & sự kiện"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-6 h-6 fill-none stroke-current stroke-[2] stroke-linecap-round stroke-linejoin-round"
            >
              <rect x="4" y="3" width="16" height="18" rx="3" />
              <line x1="8" y1="8" x2="16" y2="8" />
              <line x1="8" y1="12" x2="16" y2="12" />
              <line x1="8" y1="16" x2="12" y2="16" />
            </svg>
          </button>
          <span className={`text-[10px] text-center block mt-1 font-bold ${isExplore ? 'text-[#0f8a43]' : 'text-gray-600'}`}>
            Khám phá
          </span>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('highlights')}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all cursor-pointer ${
            isHighlights ? 'text-[#0f8a43] font-bold' : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <Flame
            className={`w-5 h-5 ${
              isHighlights ? 'text-[#0f8a43] fill-[#0f8a43]' : 'text-gray-500'
            }`}
          />
          <span className="text-[10px] mt-1">Nổi bật</span>
        </button>

        {/*  Tài khoản */}
        <button
          type="button"
          onClick={() => onNavigate(isAuthenticated ? 'profile' : 'login')}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all cursor-pointer ${
            isProfile ? 'text-[#0f8a43] font-bold' : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <User className={`w-5 h-5 ${isProfile ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
          <span className="text-[10px] mt-1">Tài khoản</span>
        </button>
      </div>
    </div>
  );
};
