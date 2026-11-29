import React, { useState } from 'react';
import {
  DollarSign,
  QrCode,
  Coins,
  Receipt,
  RotateCcw,
  Package,
  Tag,
  Plus,
  Trash2
} from 'lucide-react';
import { vklApi } from '../../services/vklapi';
import {
  vklFormatCurrency,
  vklGetPaymentMethodConfig,
  vklGetPaymentStatusConfig,
  vklFormatServiceUnit
} from '../../utils/vklhelpers';
import { useVklBooking } from '../../contexts/vklBookingContext';
import { VklDichVu, VklKhuyenMai, ServiceUnit } from '../../types/vkltypes';
import { VklModal } from '../../components/common/vklModal';

export const VklRevenuePage: React.FC = () => {
  const { refreshData } = useVklBooking();
  const [activeTab, setActiveTab] = useState<'payments' | 'services' | 'promotions'>('payments');
  const [tick, setTick] = useState(0);

  const [isSrvModalOpen, setIsSrvModalOpen] = useState(false);
  const [srvForm, setSrvForm] = useState<Partial<VklDichVu>>({
    vkl_ma_dich_vu_code: '',
    vkl_ten_dich_vu: '',
    vkl_mo_ta: '',
    vkl_don_gia: 30000,
    vkl_don_vi: 'lan',
    vkl_trang_thai: 'active'
  });

  const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
  const [promoForm, setPromoForm] = useState<Partial<VklKhuyenMai>>({
    vkl_ma_khuyen_mai_code: '',
    vkl_ten_khuyen_mai: '',
    vkl_mo_ta: '',
    vkl_loai_giam: 'percent',
    vkl_gia_tri: 15,
    vkl_don_toi_thieu: 100000,
    vkl_giam_toi_da: 50000,
    vkl_so_luong: 100,
    vkl_trang_thai: 'active'
  });

  void tick;
  const overview = vklApi.getDashboardOverview();
  const invoices = vklApi.getInvoices();
  const services = vklApi.getServices();
  const promotions = vklApi.getPromotions();

  const reload = () => {
    setTick(t => t + 1);
    refreshData();
  };

  const handleRefund = (paymentId: number) => {
    if (confirm('Xác nhận hoàn tiền cho giao dịch này?')) {
      vklApi.refundPayment(paymentId);
      reload();
    }
  };

  const handleSaveService = (e: React.FormEvent) => {
    e.preventDefault();
    vklApi.saveService(srvForm);
    setIsSrvModalOpen(false);
    setSrvForm({
      vkl_ma_dich_vu_code: '',
      vkl_ten_dich_vu: '',
      vkl_mo_ta: '',
      vkl_don_gia: 30000,
      vkl_don_vi: 'lan',
      vkl_trang_thai: 'active'
    });
    reload();
  };

  const handleSavePromo = (e: React.FormEvent) => {
    e.preventDefault();
    vklApi.savePromotion(promoForm);
    setIsPromoModalOpen(false);
    setPromoForm({
      vkl_ma_khuyen_mai_code: '',
      vkl_ten_khuyen_mai: '',
      vkl_mo_ta: '',
      vkl_loai_giam: 'percent',
      vkl_gia_tri: 15,
      vkl_don_toi_thieu: 100000,
      vkl_giam_toi_da: 50000,
      vkl_so_luong: 100,
      vkl_trang_thai: 'active'
    });
    reload();
  };

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Doanh Thu, Hóa Đơn, Dịch Vụ & Khuyến Mãi
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Đối soát giao dịch VietQR / Chuyển khoản / Tiền mặt cùng danh mục dịch vụ & khuyến mãi
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab('payments')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'payments' ? 'bg-slate-900 text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Hóa đơn ({invoices.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('services')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'services' ? 'bg-slate-900 text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Dịch vụ ({services.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('promotions')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'promotions' ? 'bg-slate-900 text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Khuyến mãi ({promotions.length})</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-tr from-emerald-800 to-teal-900 text-white p-6 rounded-3xl shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
              Tổng doanh thu đã thu (paid)
            </span>
            <DollarSign className="w-5 h-5 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-white">
            {vklFormatCurrency(overview.totalRevenue)}
          </div>
          <p className="text-xs text-emerald-200">
            Tính trực tiếp từ các giao dịch đã thanh toán
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
              1. Thu trực tuyến (VietQR / Bank)
            </span>
            <QrCode className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700">
            {vklFormatCurrency(overview.onlineRevenue)}
          </div>
          <p className="text-xs text-gray-400">
            Chuyển khoản ngân hàng & mã VietQR
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
              2. Thu tiền mặt tại quầy sân
            </span>
            <Coins className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {vklFormatCurrency(overview.directRevenue)}
          </div>
          <p className="text-xs text-gray-400">
            Khách thanh toán trực tiếp tại sân (cash)
          </p>
        </div>
      </div>

      {activeTab === 'payments' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden space-y-4 p-6">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-emerald-600" />
            <span>Danh sách phiếu thu & Hóa đơn tổng hợp (/api/invoices)</span>
          </h3>

          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-500 uppercase font-bold text-[11px]">
                <tr>
                  <th className="py-3 px-4">Số hóa đơn & Mã GD</th>
                  <th className="py-3 px-4">Mã đặt & Khách hàng</th>
                  <th className="py-3 px-4">Hình thức</th>
                  <th className="py-3 px-4">Số tiền</th>
                  <th className="py-3 px-4">Ngày tạo</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {invoices.map((inv) => {
                  const methodCfg = vklGetPaymentMethodConfig(inv.vkl_phuong_thuc);
                  const statusCfg = vklGetPaymentStatusConfig(inv.vkl_trang_thai);

                  return (
                    <tr key={inv.vkl_ma_thanh_toan} className="hover:bg-gray-50/50">
                      <td className="py-3 px-4">
                        <strong className="font-mono text-slate-900 block">{inv.vkl_so_hoa_don}</strong>
                        <span className="font-mono text-[11px] text-gray-400">{inv.vkl_ma_giao_dich}</span>
                      </td>
                      <td className="py-3 px-4">
                        <strong className="text-slate-800 block">
                          {inv.vkl_ma_dat_san} • {inv.vkl_ten_san}
                        </strong>
                        <span className="text-[11px] text-gray-500">
                          {inv.vkl_ten_nguoi_dat} ({inv.vkl_sdt_nguoi_dat})
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-gray-700">
                        {methodCfg.shortLabel}
                      </td>
                      <td className="py-3 px-4 font-bold text-emerald-700">
                        {vklFormatCurrency(inv.vkl_tong_tien)}
                      </td>
                      <td className="py-3 px-4 text-gray-500">
                        {inv.vkl_ngay_tao.slice(0, 16).replace('T', ' ')}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusCfg.color}`}>
                          {statusCfg.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {inv.vkl_trang_thai === 'paid' && (
                          <button
                            type="button"
                            onClick={() => handleRefund(inv.vkl_ma_thanh_toan)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-purple-200 text-purple-700 hover:bg-purple-50 font-bold text-[11px] cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Hoàn tiền</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'services' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Package className="w-5 h-5 text-sky-600" />
              <span>Danh mục Dịch Vụ & Thuê Dụng Cụ</span>
            </h3>
            <button
              type="button"
              onClick={() => setIsSrvModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm dịch vụ</span>
            </button>
          </div>

          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-500 uppercase font-bold text-[11px]">
                <tr>
                  <th className="py-3 px-4">Mã DV</th>
                  <th className="py-3 px-4">Tên dịch vụ & Mô tả</th>
                  <th className="py-3 px-4">Đơn giá</th>
                  <th className="py-3 px-4">Đơn vị</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {services.map(s => (
                  <tr key={s.vkl_ma_dich_vu} className="hover:bg-gray-50/50">
                    <td className="py-3 px-4 font-mono font-bold text-emerald-800">{s.vkl_ma_dich_vu_code}</td>
                    <td className="py-3 px-4">
                      <strong className="text-slate-900 block">{s.vkl_ten_dich_vu}</strong>
                      <span className="text-[11px] text-gray-500">{s.vkl_mo_ta || '—'}</span>
                    </td>
                    <td className="py-3 px-4 font-bold text-emerald-700">{vklFormatCurrency(s.vkl_don_gia)}</td>
                    <td className="py-3 px-4 text-gray-600">{vklFormatServiceUnit(s.vkl_don_vi)}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        s.vkl_trang_thai === 'active'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                          : 'bg-gray-100 text-gray-600 border-gray-200'
                      }`}>
                        {s.vkl_trang_thai === 'active' ? 'Đang bán' : 'Ngưng bán'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {s.vkl_trang_thai === 'active' && (
                        <button
                          type="button"
                          onClick={() => {
                            vklApi.deleteService(s.vkl_ma_dich_vu);
                            reload();
                          }}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                          title="Ngưng dịch vụ"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      
      {activeTab === 'promotions' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Tag className="w-5 h-5 text-amber-600" />
              <span>Danh sách Mã Khuyến Mãi Hệ Thống</span>
            </h3>
            <button
              type="button"
              onClick={() => setIsPromoModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm khuyến mãi</span>
            </button>
          </div>

          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-500 uppercase font-bold text-[11px]">
                <tr>
                  <th className="py-3 px-4">Mã KM</th>
                  <th className="py-3 px-4">Tên chương trình</th>
                  <th className="py-3 px-4">Mức giảm</th>
                  <th className="py-3 px-4">Điều kiện</th>
                  <th className="py-3 px-4">Đã dùng / SL</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {promotions.map(p => (
                  <tr key={p.vkl_ma_khuyen_mai} className="hover:bg-gray-50/50">
                    <td className="py-3 px-4 font-mono font-black text-emerald-800">{p.vkl_ma_khuyen_mai_code}</td>
                    <td className="py-3 px-4">
                      <strong className="text-slate-900 block">{p.vkl_ten_khuyen_mai}</strong>
                      <span className="text-[11px] text-gray-500">{p.vkl_mo_ta || '—'}</span>
                    </td>
                    <td className="py-3 px-4 font-bold text-rose-600">
                      {p.vkl_loai_giam === 'percent'
                        ? `-${p.vkl_gia_tri}%${p.vkl_giam_toi_da ? ` (tối đa ${vklFormatCurrency(p.vkl_giam_toi_da)})` : ''}`
                        : `-${vklFormatCurrency(p.vkl_gia_tri)}`}
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      Đơn tối thiểu: {vklFormatCurrency(p.vkl_don_toi_thieu)}
                    </td>
                    <td className="py-3 px-4 font-semibold text-gray-700">
                      {p.vkl_da_su_dung} / {p.vkl_so_luong ?? '∞'}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        p.vkl_trang_thai === 'active'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                          : 'bg-gray-100 text-gray-600 border-gray-200'
                      }`}>
                        {p.vkl_trang_thai === 'active' ? 'Đang chạy' : p.vkl_trang_thai}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {p.vkl_trang_thai === 'active' && (
                        <button
                          type="button"
                          onClick={() => {
                            vklApi.deletePromotion(p.vkl_ma_khuyen_mai);
                            reload();
                          }}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                          title="Ngưng khuyến mãi"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isSrvModalOpen && (
        <VklModal isOpen={true} onClose={() => setIsSrvModalOpen(false)} title="Thêm Dịch Vụ Mới" maxWidth="md">
          <form onSubmit={handleSaveService} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Mã dịch vụ</label>
                <input
                  type="text"
                  value={srvForm.vkl_ma_dich_vu_code || ''}
                  onChange={(e) => setSrvForm({ ...srvForm, vkl_ma_dich_vu_code: e.target.value.toUpperCase() })}
                  placeholder="DV011"
                  className="w-full p-2.5 rounded-xl border border-gray-200"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Đơn vị *</label>
                <select
                  value={srvForm.vkl_don_vi || 'lan'}
                  onChange={(e) => setSrvForm({ ...srvForm, vkl_don_vi: e.target.value as ServiceUnit })}
                  className="w-full p-2.5 rounded-xl border border-gray-200 bg-white"
                >
                  <option value="lan">Lần</option>
                  <option value="gio">Giờ</option>
                  <option value="bo">Bộ</option>
                  <option value="nguoi">Người</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Tên dịch vụ *</label>
              <input
                type="text"
                value={srvForm.vkl_ten_dich_vu || ''}
                onChange={(e) => setSrvForm({ ...srvForm, vkl_ten_dich_vu: e.target.value })}
                required
                className="w-full p-2.5 rounded-xl border border-gray-200"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Đơn giá (VNĐ) *</label>
              <input
                type="number"
                min={0}
                value={srvForm.vkl_don_gia || 0}
                onChange={(e) => setSrvForm({ ...srvForm, vkl_don_gia: Number(e.target.value) })}
                required
                className="w-full p-2.5 rounded-xl border border-gray-200"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Mô tả</label>
              <textarea
                rows={2}
                value={srvForm.vkl_mo_ta || ''}
                onChange={(e) => setSrvForm({ ...srvForm, vkl_mo_ta: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-gray-200"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setIsSrvModalOpen(false)} className="px-4 py-2 bg-gray-100 rounded-xl font-bold cursor-pointer">Hủy</button>
              <button type="submit" className="px-4 py-2 bg-emerald-700 text-white rounded-xl font-bold cursor-pointer">Lưu dịch vụ</button>
            </div>
          </form>
        </VklModal>
      )}

      {isPromoModalOpen && (
        <VklModal isOpen={true} onClose={() => setIsPromoModalOpen(false)} title="Thêm Mã Khuyến Mãi Mới" maxWidth="md">
          <form onSubmit={handleSavePromo} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Mã Code *</label>
                <input
                  type="text"
                  value={promoForm.vkl_ma_khuyen_mai_code || ''}
                  onChange={(e) => setPromoForm({ ...promoForm, vkl_ma_khuyen_mai_code: e.target.value.toUpperCase() })}
                  placeholder="PICKLE20"
                  required
                  className="w-full p-2.5 rounded-xl border border-gray-200 uppercase font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Loại giảm *</label>
                <select
                  value={promoForm.vkl_loai_giam || 'percent'}
                  onChange={(e) => setPromoForm({ ...promoForm, vkl_loai_giam: e.target.value as 'percent' | 'fixed' })}
                  className="w-full p-2.5 rounded-xl border border-gray-200 bg-white"
                >
                  <option value="percent">Phần trăm (%)</option>
                  <option value="fixed">Số tiền cố định (VNĐ)</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">Tên chương trình *</label>
              <input
                type="text"
                value={promoForm.vkl_ten_khuyen_mai || ''}
                onChange={(e) => setPromoForm({ ...promoForm, vkl_ten_khuyen_mai: e.target.value })}
                required
                className="w-full p-2.5 rounded-xl border border-gray-200"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Giá trị *</label>
                <input
                  type="number"
                  min={1}
                  value={promoForm.vkl_gia_tri || 0}
                  onChange={(e) => setPromoForm({ ...promoForm, vkl_gia_tri: Number(e.target.value) })}
                  required
                  className="w-full p-2.5 rounded-xl border border-gray-200"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Đơn tối thiểu</label>
                <input
                  type="number"
                  min={0}
                  value={promoForm.vkl_don_toi_thieu || 0}
                  onChange={(e) => setPromoForm({ ...promoForm, vkl_don_toi_thieu: Number(e.target.value) })}
                  className="w-full p-2.5 rounded-xl border border-gray-200"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Số lượng</label>
                <input
                  type="number"
                  min={1}
                  value={promoForm.vkl_so_luong || 100}
                  onChange={(e) => setPromoForm({ ...promoForm, vkl_so_luong: Number(e.target.value) })}
                  className="w-full p-2.5 rounded-xl border border-gray-200"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setIsPromoModalOpen(false)} className="px-4 py-2 bg-gray-100 rounded-xl font-bold cursor-pointer">Hủy</button>
              <button type="submit" className="px-4 py-2 bg-emerald-700 text-white rounded-xl font-bold cursor-pointer">Lưu khuyến mãi</button>
            </div>
          </form>
        </VklModal>
      )}
    </div>
  );
};

