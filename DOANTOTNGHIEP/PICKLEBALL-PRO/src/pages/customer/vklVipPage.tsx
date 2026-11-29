import React, { useState } from 'react';
import {
  Crown,
  CheckCircle2,
  Calendar,
  Sparkles,
  ArrowRight,
  QrCode,
  Coins,
  Copy,
  Check
} from 'lucide-react';
import { VKL_VIP_PACKAGES } from '../../data/vklinitialData';
import { VklVipPackage, PaymentMethod } from '../../types/vkltypes';
import { vklFormatCurrency, vklGenerateVietQrUrl } from '../../utils/vklhelpers';
import { useVklAuth } from '../../contexts/vklAuthContext';
import { VklModal } from '../../components/common/vklModal';
import { VklButton } from '../../components/common/vklButton';

import { vklApi } from '../../services/vklapi';

export const VklVipPage: React.FC<{ onNavigate: (view: string) => void }> = ({ onNavigate }) => {
  const { currentUser, isAuthenticated, registerVip } = useVklAuth();
  const [settings, setSettings] = useState(() => vklApi.getSettings());
  const [filterCycle, setFilterCycle] = useState<'all' | 'weekly' | 'monthly'>('all');
  const [selectedPkg, setSelectedPkg] = useState<VklVipPackage | null>(null);
  const [vipPaymentMethod, setVipPaymentMethod] = useState<PaymentMethod>('vietqr');
  const [loading, setLoading] = useState(false);
  const [successModal, setSuccessModal] = useState<VklVipPackage | null>(null);
  const [copiedMemo, setCopiedMemo] = useState(false);
  const [vipError, setVipError] = useState('');

  React.useEffect(() => {
    const handleUpdate = () => setSettings(vklApi.getSettings());
    window.addEventListener('picklepro_settings_updated', handleUpdate);
    return () => window.removeEventListener('picklepro_settings_updated', handleUpdate);
  }, []);

  const filteredPackages = VKL_VIP_PACKAGES.filter(p => {
    if (filterCycle === 'all') return true;
    return p.cycle === filterCycle;
  });

  const handleOpenRegister = (pkg: VklVipPackage) => {
    if (!isAuthenticated) {
      onNavigate('login');
      return;
    }
    setVipError('');
    setSelectedPkg(pkg);
  };

  const handleConfirmVip = async () => {
    if (!selectedPkg) return;
    setVipError('');
    setLoading(true);
    const res = await registerVip(selectedPkg.id, vipPaymentMethod);
    setLoading(false);
    if (res.success) {
      setSuccessModal(selectedPkg);
      setSelectedPkg(null);
    } else {
      setVipError(res.message);
    }
  };

  const transferMemo = `VIP${currentUser?.vkl_so_dien_thoai.slice(-4) || '8888'}${selectedPkg?.id.slice(0, 4).toUpperCase() || 'GOLD'}`;
  const qrUrl = selectedPkg ? vklGenerateVietQrUrl({
    bankCode: settings.bankCode || 'MB',
    accountNumber: settings.bankAccount || '0900000000',
    accountName: settings.accountOwner || 'PICKLEPRO SAN BAI',
    amount: selectedPkg.price,
    memo: transferMemo
  }) : '';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12 pb-20">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold uppercase tracking-wider">
          <Crown className="w-4 h-4 text-amber-600" />
          <span>Hội Viên PicklePro VIP Club</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">
          Đăng Ký Thẻ VIP Với Các Đặc Quyền <br className="hidden sm:inline" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-600">
            Theo Tuần & Theo Tháng
          </span>
        </h1>
        <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
          Nâng cấp trải nghiệm thể thao đỉnh cao: giảm giá sân lên tới 35%, tặng giờ chơi miễn phí, ưu tiên chọn giờ vàng và giữ lịch tập luyện cố định suốt chu kỳ.
        </p>

        {currentUser?.vkl_vip_tier && (
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold mt-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span>Bạn đang là hội viên: <strong>{currentUser.vkl_vip_tier}</strong> (Hạn dùng: {currentUser.vkl_vip_expire_date || 'Đang kích hoạt'})</span>
          </div>
        )}

        <div className="flex items-center justify-center gap-2 pt-1">
          <button
            onClick={() => onNavigate('monthly-vouchers')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-sm transition-all cursor-pointer hover:scale-105 active:scale-95"
          >
            <span>🎁 Nhập bất kỳ mã nào cũng được giảm giá theo hạng VIP - Săn Voucher Tháng 12 ngay</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            onClick={() => setFilterCycle('all')}
            className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
              filterCycle === 'all'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            Tất cả các gói ({VKL_VIP_PACKAGES.length})
          </button>
          <button
            onClick={() => setFilterCycle('weekly')}
            className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              filterCycle === 'weekly'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Đặc quyền THEO TUẦN (Weekly)</span>
          </button>
          <button
            onClick={() => setFilterCycle('monthly')}
            className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              filterCycle === 'monthly'
                ? 'bg-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/20'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            <Crown className="w-3.5 h-3.5 text-amber-600" />
            <span>Đặc quyền THEO THÁNG (Monthly)</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-stretch">
        {filteredPackages.map((pkg) => {
          const isUserCurrent = currentUser?.vkl_vip_tier === pkg.id;

          return (
            <div
              key={pkg.id}
              className={`rounded-3xl border-2 p-7 flex flex-col justify-between transition-all duration-300 relative bg-white ${
                pkg.popular
                  ? 'border-amber-400 shadow-xl ring-4 ring-amber-100'
                  : 'border-gray-200 shadow-sm hover:shadow-lg hover:border-emerald-300'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <span className={`text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full ${pkg.colorScheme.badgeBg}`}>
                  {pkg.badge}
                </span>
                <span className="text-xs font-bold text-gray-400">
                  {pkg.cycle === 'weekly' ? 'Chu kỳ 7 ngày' : 'Chu kỳ 30 ngày'}
                </span>
              </div>

              <div className="space-y-3">
                <h3 className="text-xl font-black text-slate-900">{pkg.name}</h3>
                <p className="text-xs text-gray-500 min-h-[36px] leading-relaxed">
                  {pkg.description}
                </p>

                <div className="pt-2 pb-4 border-b border-gray-100">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-slate-900">
                      {vklFormatCurrency(pkg.price)}
                    </span>
                    <span className="text-xs text-gray-500 font-medium">{pkg.periodText}</span>
                  </div>
                  <span className="text-xs text-emerald-700 font-bold mt-1 block">
                    ⚡ Giảm trực tiếp {pkg.discountCourtPercent}% giá thuê sân
                  </span>
                </div>

                <div className="space-y-2.5 pt-2">
                  <span className="text-xs font-bold text-gray-700 block uppercase tracking-wider">
                    Đặc quyền nhận được:
                  </span>
                  <ul className="space-y-2 text-xs text-gray-600">
                    {pkg.benefits.map((b, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="leading-tight">{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-gray-100">
                <VklButton
                  variant={pkg.popular ? 'amber' : 'primary'}
                  className="w-full py-3"
                  onClick={() => handleOpenRegister(pkg)}
                  disabled={isUserCurrent}
                >
                  {isUserCurrent ? 'Đang sử dụng gói này' : 'Đăng ký gói VIP này'}
                </VklButton>
              </div>
            </div>
          );
        })}
      </div>

      {selectedPkg && (
        <VklModal
          isOpen={true}
          onClose={() => setSelectedPkg(null)}
          title={`ĐĂNG KÝ ${selectedPkg.name.toUpperCase()}`}
          subtitle={`Phí hội viên: ${vklFormatCurrency(selectedPkg.price)} ${selectedPkg.periodText}`}
          maxWidth="lg"
        >
          <div className="space-y-5">
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Hội viên đăng ký:</span>
                <strong className="text-gray-900">{currentUser?.vkl_ho_ten}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Số điện thoại:</span>
                <strong className="text-gray-900">{currentUser?.vkl_so_dien_thoai}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Giảm giá sân:</span>
                <strong className="text-emerald-700 font-bold">{selectedPkg.discountCourtPercent}% trên mọi lượt đặt</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Giờ chơi tặng kèm:</span>
                <strong className="text-amber-800 font-bold">{selectedPkg.freeHoursPerCycle} giờ miễn phí</strong>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">
                Phương thức thanh toán thẻ VIP
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div
                  onClick={() => setVipPaymentMethod('vietqr')}
                  className={`p-3 rounded-xl border-2 cursor-pointer flex items-center gap-2 text-xs font-bold ${
                    vipPaymentMethod === 'vietqr'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                      : 'border-gray-200 text-gray-700'
                  }`}
                >
                  <QrCode className="w-4 h-4 text-emerald-600" />
                  <span>Trực tuyến VietQR</span>
                </div>
                <div
                  onClick={() => setVipPaymentMethod('cash')}
                  className={`p-3 rounded-xl border-2 cursor-pointer flex items-center gap-2 text-xs font-bold ${
                    vipPaymentMethod === 'cash'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                      : 'border-gray-200 text-gray-700'
                  }`}
                >
                  <Coins className="w-4 h-4 text-emerald-600" />
                  <span>Tại quầy sân</span>
                </div>
              </div>
            </div>

            {vipPaymentMethod === 'vietqr' && (
              <div className="bg-slate-900 text-white p-4 rounded-2xl flex flex-col items-center space-y-3">
                <p className="text-xs text-emerald-400 font-bold text-center">
                  Quét mã VietQR chuyển khoản phí kích hoạt VIP
                </p>
                <img src={qrUrl} alt="VietQR VIP" className="w-40 h-40 bg-white p-2 rounded-xl" />
                <div className="text-xs text-center space-y-1">
                  <p className="text-slate-400">Nội dung chuyển khoản:</p>
                  <div className="flex items-center gap-2 justify-center font-mono font-bold text-amber-300">
                    <span>{transferMemo}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(transferMemo);
                        setCopiedMemo(true);
                        setTimeout(() => setCopiedMemo(false), 2000);
                      }}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700"
                    >
                      {copiedMemo ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {vipError && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold mb-3">
                {vipError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <VklButton variant="outline" onClick={() => setSelectedPkg(null)} disabled={loading}>
                Đóng
              </VklButton>
              <VklButton
                variant="amber"
                onClick={handleConfirmVip}
                loading={loading}
                icon={<Crown className="w-4 h-4 text-slate-950" />}
              >
                Xác nhận nâng cấp VIP ngay
              </VklButton>
            </div>
          </div>
        </VklModal>
      )}

      {successModal && (
        <VklModal
          isOpen={true}
          onClose={() => setSuccessModal(null)}
          title="🎉 NÂNG CẤP VIP THÀNH CÔNG"
          maxWidth="md"
        >
          <div className="text-center space-y-4 py-3">
            <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 mx-auto flex items-center justify-center font-bold">
              <Crown className="w-8 h-8" />
            </div>
            <h4 className="text-lg font-black text-slate-900">
              Chúc mừng bạn đã gia nhập {successModal.name}!
            </h4>
            <p className="text-xs text-gray-600 leading-relaxed">
              Tài khoản của bạn đã được kích hoạt đặc quyền giảm {successModal.discountCourtPercent}% giá sân cùng các ưu đãi tuần/tháng. Khi đặt sân, hệ thống sẽ tự động trừ ưu đãi!
            </p>
            <div className="pt-2">
              <VklButton
                variant="primary"
                className="w-full py-3"
                onClick={() => {
                  setSuccessModal(null);
                  onNavigate('booking-visual');
                }}
              >
                Trải nghiệm đặt sân với giá VIP ngay
              </VklButton>
            </div>
          </div>
        </VklModal>
      )}
    </div>
  );
};
