import React, { useState } from 'react';
import { Crown, Search } from 'lucide-react';
import { vklApi } from '../../services/vklapi';
import { vklGetUserStatusConfig } from '../../utils/vklhelpers';
import { VklNguoiDung, UserStatus } from '../../types/vkltypes';
import { VKL_VIP_PACKAGES } from '../../data/vklinitialData';

export const VklUserManagementPage: React.FC = () => {
  const [users, setUsers] = useState<VklNguoiDung[]>(() => vklApi.getUsers());
  const [searchTerm, setSearchTerm] = useState('');

  const handleChangeStatus = (u: VklNguoiDung, nextStatus: UserStatus) => {
    vklApi.updateUserStatus(u.vkl_ma_nguoi_dung, nextStatus);
    setUsers(vklApi.getUsers());
  };

  const filtered = users.filter(u => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      u.vkl_ho_ten.toLowerCase().includes(term) ||
      u.vkl_email.toLowerCase().includes(term) ||
      u.vkl_so_dien_thoai.includes(term)
    );
  });

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Quản Lý Người Dùng & Hội Viên
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          Theo dõi tài khoản khách hàng, phân quyền quản trị và trạng thái hoạt động
        </p>
      </div>

      <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo tên, email hoặc số điện thoại..."
            className="w-full text-xs pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-emerald-600 focus:bg-white"
          />
        </div>
        <span className="text-xs font-bold text-gray-500">
          Tổng cộng: {filtered.length} tài khoản
        </span>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/80 border-b border-gray-100 text-gray-500 uppercase tracking-wider text-[11px] font-bold">
              <tr>
                <th className="py-4 px-5">Người dùng</th>
                <th className="py-4 px-5">Số điện thoại</th>
                <th className="py-4 px-5">Vai trò</th>
                <th className="py-4 px-5">Hạng thẻ VIP</th>
                <th className="py-4 px-5">Trạng thái</th>
                <th className="py-4 px-5 text-right">Khóa / Mở khóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((u) => {
                const vip = u.vkl_vip_tier ? VKL_VIP_PACKAGES.find(p => p.id === u.vkl_vip_tier) : null;

                return (
                  <tr key={u.vkl_ma_nguoi_dung} className="hover:bg-gray-50/60 transition-colors">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white font-bold flex items-center justify-center text-sm shadow-xs">
                          {u.vkl_ho_ten.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <strong className="text-sm font-bold text-gray-900 block">{u.vkl_ho_ten}</strong>
                          <span className="text-[11px] text-gray-400">{u.vkl_email}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-5 font-semibold text-emerald-700">
                      {u.vkl_so_dien_thoai}
                    </td>

                    <td className="py-4 px-5">
                      <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                        u.vkl_vai_tro === 'admin'
                          ? 'bg-amber-100 text-amber-900 border-amber-300'
                          : 'bg-gray-100 text-gray-700 border-gray-200'
                      }`}>
                        {u.vkl_vai_tro === 'admin' ? '🛡️ Admin' : '👤 Khách hàng'}
                      </span>
                    </td>

                    <td className="py-4 px-5">
                      {vip ? (
                        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-300 flex items-center gap-1 w-fit">
                          <Crown className="w-3.5 h-3.5 text-amber-600" />
                          <span>{vip.badge}</span>
                        </span>
                      ) : (
                        <span className="text-[11px] text-gray-400">Phổ thông</span>
                      )}
                    </td>

                    <td className="py-4 px-5">
                      {(() => {
                        const statusCfg = vklGetUserStatusConfig(u.vkl_trang_thai);
                        return (
                          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${statusCfg.color}`}>
                            {statusCfg.label}
                          </span>
                        );
                      })()}
                    </td>

                    <td className="py-4 px-5 text-right">
                      <select
                        value={u.vkl_trang_thai}
                        onChange={(e) => handleChangeStatus(u, e.target.value as UserStatus)}
                        className="px-3 py-1.5 rounded-xl font-bold text-xs border border-gray-200 bg-white cursor-pointer outline-none focus:border-emerald-600"
                      >
                        <option value="active">Đang hoạt động (active)</option>
                        <option value="inactive">Ngừng hoạt động (inactive)</option>
                        <option value="locked">Khóa tài khoản (locked)</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
