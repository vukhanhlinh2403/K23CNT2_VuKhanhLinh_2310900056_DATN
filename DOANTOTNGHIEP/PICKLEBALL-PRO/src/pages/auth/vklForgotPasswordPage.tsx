import React, { useState } from 'react';
import { Phone, Lock, CheckCircle2, ArrowLeft, ShieldAlert, KeyRound } from 'lucide-react';
import { useVklAuth } from '../../contexts/vklAuthContext';
import { VklButton } from '../../components/common/vklButton';
import { VklInput } from '../../components/common/vklInput';

interface VklForgotPasswordPageProps {
  onNavigate: (view: string, param?: any) => void;
}

export const VklForgotPasswordPage: React.FC<VklForgotPasswordPageProps> = ({ onNavigate }) => {
  const { forgotPassword } = useVklAuth();
  const [phone, setPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!phone.trim()) {
      setError('Vui lòng nhập số điện thoại đã đăng ký');
      return;
    }
    if (newPassword.length < 8) {
      setError('Mật khẩu mới phải có tối thiểu 8 ký tự');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Xác nhận mật khẩu mới không khớp');
      return;
    }

    setLoading(true);
    const res = await forgotPassword(phone.trim(), newPassword);
    setLoading(false);

    if (res.success) {
      setSuccessMsg(res.message);
      // Người dùng có thể quay lại nhập mật khẩu vừa tạo mới
      setTimeout(() => {
        onNavigate('login', { prefillPhone: phone, prefillPass: newPassword });
      }, 2500);
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl border border-gray-100 shadow-xl p-8 space-y-6">
        <button
          onClick={() => onNavigate('login')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-emerald-700 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại đăng nhập</span>
        </button>

        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 mx-auto flex items-center justify-center font-bold">
            <KeyRound className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">Thiết Lập Mật Khẩu Mới</h2>
          <p className="text-xs text-gray-500 leading-relaxed">
            Chỉ cần nhập <strong>số điện thoại</strong> đã đăng ký và <strong>mật khẩu mới</strong>, sau đó bạn có thể đăng nhập ngay với mật khẩu vừa tạo mới.
          </p>
        </div>

        {successMsg && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 space-y-2 text-center animate-in fade-in">
            <div className="flex items-center justify-center gap-1.5 font-bold text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
            <p className="text-[11px] text-emerald-700">
              Đang tự động chuyển hướng về trang đăng nhập...
            </p>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <VklInput
            label="1. Số điện thoại đăng ký *"
            type="tel"
            placeholder="Ví dụ: 0912345678"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            leftIcon={<Phone className="w-4 h-4" />}
            required
          />

          <VklInput
            label="2. Nhập mật khẩu mới *"
            type="password"
            placeholder="Tối thiểu 8 ký tự"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            leftIcon={<Lock className="w-4 h-4" />}
            required
          />

          <VklInput
            label="3. Xác nhận mật khẩu mới *"
            type="password"
            placeholder="Nhập lại mật khẩu mới"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            leftIcon={<Lock className="w-4 h-4" />}
            required
          />

          <div className="pt-2">
            <VklButton
              type="submit"
              variant="amber"
              className="w-full py-3 text-sm font-bold shadow-md"
              loading={loading}
            >
              Cập nhật mật khẩu & Đăng nhập
            </VklButton>
          </div>
        </form>

        <div className="pt-2 border-t border-gray-100 text-center">
          <span className="text-[11px] text-gray-400">
            Số điện thoại mẫu có trong cơ sở dữ liệu: <strong className="text-gray-600">0912345678</strong> (Nguyễn Văn An) hoặc <strong className="text-gray-600">0911111111</strong> (Trần Thị Bình)
          </span>
        </div>
      </div>
    </div>
  );
};
