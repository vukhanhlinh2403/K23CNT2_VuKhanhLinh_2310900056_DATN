import React, { useState } from 'react';
import { Mail, Lock, LogIn, } from 'lucide-react';
import { useVklAuth } from '../../contexts/vklAuthContext';
import { VklButton } from '../../components/common/vklButton';
import { VklInput } from '../../components/common/vklInput';

interface VklLoginPageProps {
  onNavigate: (view: string, param?: any) => void;
  prefill?: { prefillPhone?: string; prefillPass?: string };
}

export const VklLoginPage: React.FC<VklLoginPageProps> = ({ onNavigate, prefill }) => {
  const { login } = useVklAuth();
  const [emailOrPhone, setEmailOrPhone] = useState(prefill?.prefillPhone || 'an@example.com');
  const [password, setPassword] = useState(prefill?.prefillPass || 'KhachHang@123');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const res = await login(emailOrPhone, password);
    setLoading(false);

    if (res.success) {
      if (res.user?.vkl_vai_tro === 'admin') {
        onNavigate('admin-dashboard');
      } else {
        onNavigate('booking-visual');
      }
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl border border-gray-100 shadow-xl p-8 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center font-bold">
            <LogIn className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">Đăng Nhập PicklePro</h2>
          <p className="text-xs text-gray-500">
            Đăng nhập để đặt sân, nhận đặc quyền VIP và quản lý lịch thi đấu
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <VklInput
            label="Email hoặc Số điện thoại"
            placeholder="admin@picklepro.vn hoặc 0912345678"
            value={emailOrPhone}
            onChange={(e) => setEmailOrPhone(e.target.value)}
            leftIcon={<Mail className="w-4 h-4" />}
            required
          />

          <VklInput
            label="Mật khẩu"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leftIcon={<Lock className="w-4 h-4" />}
            required
          />

          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2 cursor-pointer select-none text-gray-600">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded accent-emerald-600 w-4 h-4"
              />
              <span>Ghi nhớ đăng nhập</span>
            </label>

            <button
              type="button"
              onClick={() => onNavigate('forgot-password')}
              className="font-bold text-emerald-700 hover:underline cursor-pointer"
            >
              Quên mật khẩu?
            </button>
          </div>

          <div className="pt-2">
            <VklButton
              type="submit"
              variant="primary"
              className="w-full py-3 text-sm font-bold shadow-md"
              loading={loading}
            >
              Đăng Nhập Ngay
            </VklButton>
          </div>
        </form>

        <div className="text-center pt-2 border-t border-gray-100 text-xs text-gray-500">
          Chưa có tài khoản?{' '}
          <button
            onClick={() => onNavigate('register')}
            className="font-bold text-emerald-700 hover:underline cursor-pointer"
          >
            Đăng ký tài khoản mới →
          </button>
        </div>
      </div>
    </div>
  );
};
