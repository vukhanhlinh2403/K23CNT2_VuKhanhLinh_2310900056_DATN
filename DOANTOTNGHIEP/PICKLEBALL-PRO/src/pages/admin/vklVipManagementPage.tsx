import React, { useState } from 'react';
import {
  Crown,
  Search,
  Plus,
  CheckCircle2,
} from 'lucide-react';
import { vklApi } from '../../services/vklapi';
import { VKL_VIP_PACKAGES } from '../../data/vklinitialData';
import { VklModal } from '../../components/common/vklModal';
import { VipTierId } from '../../types/vkltypes';

export const VklVipManagementPage: React.FC = () => {
  const [users, setUsers] = useState(() => vklApi.getUsers());
  const [searchTerm, setSearchTerm] = useState('');
  const [grantModalOpen, setGrantModalOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number>(users[0]?.vkl_ma_nguoi_dung || 1);
  const [selectedTier, setSelectedTier] = useState<VipTierId>('gold_month');
  const [successMsg, setSuccessMsg] = useState('');

  // VIP users
  const vipUsers = users.filter(u => !!u.vkl_vip_tier);

  const filteredUsers = vipUsers.filter(u =>
    u.vkl_ho_ten.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.vkl_so_dien_thoai.includes(searchTerm)
  );

  const handleGrantVip = () => {
    vklApi.registerVipTier(selectedUserId, selectedTier, 'vietqr');
    setUsers(vklApi.getUsers());
    setSuccessMsg('Đã cấp quyền thẻ VIP thành công cho người dùng!');
    setGrantModalOpen(false);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Crown className="w-6 h-6 text-amber-500" />
            <span>Quản Lý Hội Viên VIP</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Theo dõi đặc quyền thẻ VIP theo Tuần & theo Tháng của các câu lạc bộ và cá nhân
          </p>
        </div>

        <button
          onClick={() => setGrantModalOpen(true)}
          className="bg-[#15803d] hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Cấp thẻ VIP cho thành viên</span>
        </button>
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs">
          <span className="text-xs font-semibold text-gray-500">Tổng hội viên VIP đang hoạt động</span>
          <span className="text-3xl font-black text-amber-600 block mt-1">{vipUsers.length}</span>
          <span className="text-[11px] text-emerald-600 font-bold block mt-1">Đồng bộ từ danh sách người dùng</span>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs">
          <span className="text-xs font-semibold text-gray-500">Gói được ưa chuộng nhất</span>
          <span className="text-xl font-black text-slate-900 block mt-1">VIP Tháng Vàng (Gold)</span>
          <span className="text-[11px] text-gray-400 font-medium block mt-1">Chiếm 64% lượng đăng ký</span>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs">
          <span className="text-xs font-semibold text-gray-500">Giảm giá trung bình sân</span>
          <span className="text-3xl font-black text-emerald-700 block mt-1">20 - 35%</span>
          <span className="text-[11px] text-gray-400 font-medium block mt-1">Ưu tiên slot giờ vàng 17h - 21h</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full max-w-sm">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo tên hoặc số điện thoại..."
              className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-emerald-600 focus:bg-white transition-all"
            />
          </div>
          <span className="text-xs font-bold text-gray-500">
            Hiển thị {filteredUsers.length} hội viên VIP
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-gray-400 font-bold border-b border-gray-100 pb-3">
                <th className="py-2.5 pr-3">Họ và tên</th>
                <th className="py-2.5 px-3">Số điện thoại</th>
                <th className="py-2.5 px-3">Gói VIP sở hữu</th>
                <th className="py-2.5 px-3">Giảm giá sân</th>
                <th className="py-2.5 px-3">Hạn sử dụng</th>
                <th className="py-2.5 pl-3 text-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredUsers.length > 0 ? (
                filteredUsers.map((u) => {
                  const pkg = VKL_VIP_PACKAGES.find(p => p.id === u.vkl_vip_tier);
                  return (
                    <tr key={u.vkl_ma_nguoi_dung} className="hover:bg-gray-50/70 transition-colors">
                      <td className="py-3.5 pr-3 font-bold text-gray-900">
                        {u.vkl_ho_ten}
                      </td>
                      <td className="py-3.5 px-3 text-emerald-700 font-bold">
                        {u.vkl_so_dien_thoai}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                          👑 {pkg?.name || u.vkl_vip_tier}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-black text-emerald-700">
                        {pkg?.discountCourtPercent ? `-${pkg.discountCourtPercent}%` : '-20%'}
                      </td>
                      <td className="py-3.5 px-3 text-gray-600">
                        {u.vkl_vip_expire_date || '30 ngày tới'}
                      </td>
                      <td className="py-3.5 pl-3 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                          Đang hoạt động
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-400">
                    Chưa có hội viên VIP nào phù hợp với tìm kiếm
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {grantModalOpen && (
        <VklModal
          isOpen={true}
          onClose={() => setGrantModalOpen(false)}
          title="Cấp Quyền Hội Viên VIP"
          subtitle="Chọn khách hàng và gói đặc quyền VIP mong muốn"
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-gray-700 mb-1">Chọn thành viên:</label>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-gray-200 bg-white font-medium"
              >
                {users.map(u => (
                  <option key={u.vkl_ma_nguoi_dung} value={u.vkl_ma_nguoi_dung}>
                    {u.vkl_ho_ten} ({u.vkl_so_dien_thoai}) - {u.vkl_email}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Gói VIP đặc quyền:</label>
              <select
                value={selectedTier}
                onChange={(e) => setSelectedTier(e.target.value as VipTierId)}
                className="w-full p-2.5 rounded-xl border border-gray-200 bg-white font-medium"
              >
                {VKL_VIP_PACKAGES.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.periodText}) - Giảm {p.discountCourtPercent}% giá sân
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
              <button
                onClick={() => setGrantModalOpen(false)}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl font-bold"
              >
                Hủy
              </button>
              <button
                onClick={handleGrantVip}
                className="px-4 py-2 bg-[#15803d] hover:bg-emerald-700 text-white rounded-xl font-bold shadow-sm"
              >
                Xác nhận cấp VIP
              </button>
            </div>
          </div>
        </VklModal>
      )}
    </div>
  );
};
