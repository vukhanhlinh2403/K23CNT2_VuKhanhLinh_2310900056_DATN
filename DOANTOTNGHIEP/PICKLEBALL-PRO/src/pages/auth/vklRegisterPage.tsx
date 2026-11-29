import React, { useState } from 'react';
import { User, Mail, Phone, Lock, UserPlus, ArrowLeft } from 'lucide-react';
import { useVklAuth } from '../../contexts/vklAuthContext';
import { VklButton } from '../../components/common/vklButton';
import { VklInput } from '../../components/common/vklInput';

interface VklRegisterPageProps {
  onNavigate: (view: string, param?: any) => void;
}

export const VklRegisterPage: React.FC<VklRegisterPageProps> = ({ onNavigate }) => {
  const { register } = useVklAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Mật khẩu tối thiểu 8 ký tự');
      return;
    }
    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp');
      return;
    }

    setLoading(true);
    const res = await register(fullName.trim(), email.trim(), phone.trim(), password);
    setLoading(false);

    if (res.success) {
      onNavigate('vip');
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl border border-gray-100 shadow-xl p-8 space-y-6">
        <button
          onClick={() => onNavigate('login')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-emerald-700 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại đăng nhập</span>
        </button>

        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center font-bold">
            <UserPlus className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">Đăng Ký Tài Khoản</h2>
          <p className="text-xs text-gray-500">
            Tạo tài khoản để đặt sân nhanh, tích điểm và nhận ưu đãi VIP
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <VklInput
            label="Họ và tên *"
            placeholder="Nguyễn Văn A"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            leftIcon={<User className="w-4 h-4" />}
            required
          />

          <VklInput
            label="Email *"
            type="email"
            placeholder="example@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={<Mail className="w-4 h-4" />}
            required
          />

          <VklInput
            label="Số điện thoại *"
            type="tel"
            placeholder="0912345678"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            leftIcon={<Phone className="w-4 h-4" />}
            required
          />

          <VklInput
            label="Mật khẩu *"
            type="password"
            placeholder="Tối thiểu 8 ký tự"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leftIcon={<Lock className="w-4 h-4" />}
            required
          />

          <VklInput
            label="Xác nhận mật khẩu *"
            type="password"
            placeholder="Nhập lại mật khẩu"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            leftIcon={<Lock className="w-4 h-4" />}
            required
          />

          <div className="pt-2">
            <VklButton
              type="submit"
              variant="primary"
              className="w-full py-3 text-sm font-bold shadow-md"
              loading={loading}
            >
              Hoàn Tất Đăng Ký
            </VklButton>
          </div>
        </form>

        <div className="text-center pt-2 border-t border-gray-100 text-xs text-gray-500">
          Đã có tài khoản?{' '}
          <button
            onClick={() => onNavigate('login')}
            className="font-bold text-emerald-700 hover:underline cursor-pointer"
          >
            Đăng nhập ngay
          </button>
        </div>
      </div>
    </div>
  );
};
