import React, { useState } from 'react';
import { User, Crown } from 'lucide-react';
import { useVklAuth } from '../../contexts/vklAuthContext';
import { VKL_VIP_PACKAGES } from '../../data/vklinitialData';
import { VklButton } from '../../components/common/vklButton';

export const VklProfilePage: React.FC<{ onNavigate: (view: string) => void }> = ({ onNavigate }) => {
  const { currentUser, refreshUser } = useVklAuth();
  const [phone, setPhone] = useState(currentUser?.vkl_so_dien_thoai || '');
  const [newPassword, setNewPassword] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-3xl border border-gray-100 shadow-xl text-center space-y-4">
        <User className="w-12 h-12 text-emerald-600 mx-auto" />
        <h3 className="text-xl font-bold text-gray-900">Vui lòng đăng nhập</h3>
        <p className="text-xs text-gray-500">
          Bạn cần đăng nhập tài khoản để xem và quản lý thông tin hồ sơ cũng như quyền lợi thẻ VIP.
        </p>
        <VklButton variant="primary" className="w-full py-2.5" onClick={() => onNavigate('login')}>
          Đăng nhập ngay
        </VklButton>
      </div>
    );
  }

  const vipPkg = currentUser.vkl_vip_tier
    ? VKL_VIP_PACKAGES.find(p => p.id === currentUser.vkl_vip_tier)
    : null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 pb-20">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Thông Tin Tài Khoản</h1>
        <p className="text-xs text-gray-500 mt-1">
          Quản lý hồ sơ cá nhân và trạng thái thẻ hội viên VIP
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm text-center space-y-4">
          <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-black text-3xl mx-auto flex items-center justify-center shadow-md">
            {currentUser.vkl_ho_ten.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="font-bold text-base text-gray-900">{currentUser.vkl_ho_ten}</h3>
            <span className="text-xs text-gray-500">{currentUser.vkl_email}</span>
          </div>

          <div className="pt-2 border-t border-gray-100 space-y-2">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
              Vai trò tài khoản:
            </span>
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
              currentUser.vkl_vai_tro === 'admin'
                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            }`}>
              {currentUser.vkl_vai_tro === 'admin' ? '🛡️ Quản trị viên (Admin)' : '👤 Khách hàng'}
            </span>
          </div>
        </div>

        <div className="md:col-span-2 space-y-6">
          <div className="bg-gradient-to-r from-amber-50 to-yellow-100 p-6 rounded-3xl border border-amber-200 shadow-sm flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-black">
                <Crown className="w-4 h-4" /> THẺ HỘI VIÊN VIP
              </span>
              <span className="text-xs text-amber-800 font-semibold">
                Hạn dùng: {currentUser.vkl_vip_expire_date || 'Chưa kích hoạt'}
              </span>
            </div>

            <div>
              <h4 className="text-xl font-black text-slate-900">
                {vipPkg ? vipPkg.name : 'Tài Khoản Phổ Thông (Chưa nâng cấp VIP)'}
              </h4>
              <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                {vipPkg
                  ? `Đặc quyền: Giảm ${vipPkg.discountCourtPercent}% giá sân, ${vipPkg.freeHoursPerCycle} giờ chơi miễn phí, ưu tiên giữ lịch trước.`
                  : 'Đăng ký thẻ VIP ngay để nhận chiết khấu tiền sân từ 10% đến 35%, tặng kèm giờ chơi và nước uống.'}
              </p>
            </div>

            <div className="pt-2">
              <VklButton
                variant="amber"
                size="sm"
                onClick={() => onNavigate('vip')}
                icon={<Crown className="w-4 h-4 text-slate-950" />}
              >
                {vipPkg ? 'Nâng cấp lên gói VIP cao hơn' : 'Xem các gói Thẻ VIP'}
              </VklButton>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4">
            <h4 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">
              Chi tiết hồ sơ
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-gray-400 block mb-1">Họ và tên</span>
                <span className="font-bold text-gray-900 text-sm">{currentUser.vkl_ho_ten}</span>
              </div>
              <div>
                <span className="text-gray-400 block mb-1">Email</span>
                <span className="font-bold text-gray-900 text-sm">{currentUser.vkl_email}</span>
              </div>
              <div>
                <span className="text-gray-400 block mb-1">Số điện thoại liên hệ</span>
                <span className="font-bold text-emerald-700 text-sm">{currentUser.vkl_so_dien_thoai}</span>
              </div>
              <div>
                <span className="text-gray-400 block mb-1">Ngày tham gia hệ thống</span>
                <span className="font-medium text-gray-700 text-sm">
                  {currentUser.vkl_ngay_tao ? currentUser.vkl_ngay_tao.slice(0, 10) : '2026-10-18'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
