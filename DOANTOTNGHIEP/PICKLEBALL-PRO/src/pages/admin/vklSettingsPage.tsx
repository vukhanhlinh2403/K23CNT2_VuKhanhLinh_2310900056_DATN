import React, { useState, useEffect } from 'react';
import {
  Settings,
  MapPin,
  QrCode,
  Save,
  CheckCircle2,
  RotateCcw
} from 'lucide-react';
import { vklApi, VKL_DEFAULT_SETTINGS } from '../../services/vklapi';
import { VklSystemSettings } from '../../types/vkltypes';

export const VklSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<VklSystemSettings>(() => vklApi.getSettings());
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    const handleUpdate = () => {
      setSettings(vklApi.getSettings());
    };
    window.addEventListener('picklepro_settings_updated', handleUpdate);
    return () => window.removeEventListener('picklepro_settings_updated', handleUpdate);
  }, []);

  const handleChange = (field: keyof VklSystemSettings, value: string) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    vklApi.saveSettings(settings);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3500);
  };

  const handleResetDefaults = () => {
    if (window.confirm('Bạn có chắc chắn muốn khôi phục về cài đặt mặc định ban đầu không?')) {
      const reset = vklApi.saveSettings(VKL_DEFAULT_SETTINGS);
      setSettings(reset);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1200px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Settings className="w-6 h-6 text-[#16a34a]" />
            <span>Cài Đặt Hệ Thống PicklePro</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Cấu hình thông tin hoạt động cụm sân, hotline hỗ trợ và cổng thanh toán trực tuyến
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetDefaults}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:text-slate-900 hover:bg-gray-100 transition-colors w-fit"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Khôi phục mặc định</span>
        </button>
      </div>

      {savedSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2.5 animate-in fade-in duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>
            Đã lưu thành công các thiết lập hệ thống! Thông tin mới đã được đồng bộ tức thì sang toàn bộ trang Người dùng (Header, Footer, Thanh toán VietQR).
          </span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Thông tin cụm sân */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-600" />
            <span>Thông tin cơ sở & Thời gian hoạt động</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-gray-700 mb-1">Địa chỉ cụm sân:</label>
              <input
                type="text"
                value={settings.address}
                onChange={(e) => handleChange('address', e.target.value)}
                className="w-full p-2.5 rounded-xl border border-gray-200 bg-gray-50/50 outline-none focus:border-emerald-600 focus:bg-white text-gray-900 font-medium"
                required
              />
              <span className="text-[11px] text-gray-400 mt-1 block">
                Hiển thị trên Header, Footer, và thông tin chi tiết từng sân.
              </span>
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Hotline đặt lịch cố định:</label>
              <input
                type="text"
                value={settings.hotline}
                onChange={(e) => handleChange('hotline', e.target.value)}
                className="w-full p-2.5 rounded-xl border border-gray-200 bg-gray-50/50 outline-none focus:border-emerald-600 focus:bg-white text-gray-900 font-bold"
                required
              />
              <span className="text-[11px] text-gray-400 mt-1 block">
                Số điện thoại liên hệ hỗ trợ trên thanh thông báo khách hàng.
              </span>
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Khung giờ mở cửa hàng ngày:</label>
              <input
                type="text"
                value={settings.openingHours}
                onChange={(e) => handleChange('openingHours', e.target.value)}
                className="w-full p-2.5 rounded-xl border border-gray-200 bg-gray-50/50 outline-none focus:border-emerald-600 focus:bg-white text-gray-900 font-medium"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Quy chuẩn mặt sân:</label>
              <input
                type="text"
                value={settings.courtStandard}
                onChange={(e) => handleChange('courtStandard', e.target.value)}
                className="w-full p-2.5 rounded-xl border border-gray-200 bg-gray-50/50 outline-none focus:border-emerald-600 focus:bg-white text-gray-900 font-medium"
              />
            </div>
          </div>
        </div>

        {/* Tài khoản nhận thanh toán trực tuyến VietQR */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 flex items-center gap-2">
            <QrCode className="w-4 h-4 text-emerald-600" />
            <span>Cổng Thanh Toán Trực Tuyến Tự Động (VietQR)</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-gray-700 mb-1">Ngân hàng thụ hưởng:</label>
              <input
                type="text"
                value={settings.bankName}
                onChange={(e) => handleChange('bankName', e.target.value)}
                className="w-full p-2.5 rounded-xl border border-gray-200 bg-gray-50/50 outline-none focus:border-emerald-600 focus:bg-white text-gray-900 font-medium"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Số tài khoản nhận tiền:</label>
              <input
                type="text"
                value={settings.bankAccount}
                onChange={(e) => handleChange('bankAccount', e.target.value)}
                className="w-full p-2.5 rounded-xl border border-gray-200 bg-gray-50/50 outline-none focus:border-emerald-600 focus:bg-white font-mono font-bold text-emerald-800"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Chủ tài khoản (viết hoa không dấu):</label>
              <input
                type="text"
                value={settings.accountOwner}
                onChange={(e) => handleChange('accountOwner', e.target.value.toUpperCase())}
                className="w-full p-2.5 rounded-xl border border-gray-200 bg-gray-50/50 outline-none focus:border-emerald-600 focus:bg-white uppercase font-bold text-gray-900"
                required
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="bg-[#15803d] hover:bg-emerald-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-md transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Lưu tất cả thay đổi</span>
          </button>
        </div>
      </form>
    </div>
  );
};
