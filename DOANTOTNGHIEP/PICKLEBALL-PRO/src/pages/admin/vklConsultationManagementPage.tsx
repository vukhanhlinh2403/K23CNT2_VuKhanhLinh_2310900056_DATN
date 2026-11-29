import React, { useState, useEffect } from 'react';
import {
  Stethoscope,
  Search,
  Trash2,
  X,
  PhoneCall,
  RefreshCw
} from 'lucide-react';
import { vklApi } from '../../services/vklapi';
import { vklGetTuVanStatusConfig } from '../../utils/vklhelpers';
import { VklTuVan, TuVanStatus } from '../../types/vkltypes';

export const VklConsultationManagementPage: React.FC = () => {
  const [consultations, setConsultations] = useState<VklTuVan[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | TuVanStatus>('all');

  const [editingItem, setEditingItem] = useState<VklTuVan | null>(null);
  const [targetStatus, setTargetStatus] = useState<TuVanStatus>('processing');
  const [adminReply, setAdminReply] = useState('');
  const [specialistNote, setSpecialistNote] = useState('');

  const loadData = () => {
    setConsultations(vklApi.getConsultations());
  };

  useEffect(() => {
    loadData();
    const handleUpdate = () => loadData();
    window.addEventListener('picklepro_consultations_updated', handleUpdate);
    return () => window.removeEventListener('picklepro_consultations_updated', handleUpdate);
  }, []);

  const openProcessModal = (item: VklTuVan) => {
    setEditingItem(item);
    setTargetStatus(item.vkl_trang_thai === 'new' ? 'processing' : item.vkl_trang_thai);
    setAdminReply(item.vkl_phan_hoi || '');
    setSpecialistNote(item.vkl_chuyen_vien || '');
  };

  const handleSaveProcess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    vklApi.updateConsultation(editingItem.vkl_ma_tu_van, {
      vkl_trang_thai: targetStatus,
      vkl_phan_hoi: adminReply.trim() || null,
      vkl_chuyen_vien: specialistNote.trim() || editingItem.vkl_chuyen_vien
    });

    setEditingItem(null);
  };

  const handleDelete = (id: number) => {
    if (confirm('Bạn có chắc chắn muốn xóa bản ghi tư vấn này?')) {
      vklApi.deleteConsultation(id);
    }
  };

  const filtered = consultations.filter((item) => {
    if (filterStatus !== 'all' && item.vkl_trang_thai !== filterStatus) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchName = item.vkl_ho_ten.toLowerCase().includes(q);
      const matchPhone = item.vkl_so_dien_thoai.includes(q);
      const matchCode = item.vkl_ma_yeu_cau.toLowerCase().includes(q);
      const matchSubject = item.vkl_chu_de.toLowerCase().includes(q);
      return matchName || matchPhone || matchCode || matchSubject;
    }
    return true;
  });

  const countNew = consultations.filter(c => c.vkl_trang_thai === 'new').length;
  const countProcessing = consultations.filter(c => c.vkl_trang_thai === 'processing').length;
  const countContacted = consultations.filter(c => c.vkl_trang_thai === 'contacted').length;
  const countCompleted = consultations.filter(c => c.vkl_trang_thai === 'completed').length;
  const countCancelled = consultations.filter(c => c.vkl_trang_thai === 'cancelled').length;

  return (
    <div className="p-4 sm:p-8 space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-2 rounded-xl bg-emerald-700 text-white font-bold shadow-sm">
              <Stethoscope className="w-5 h-5" />
            </span>
            <span className="text-xs font-black uppercase tracking-wider text-emerald-700">
              TRANG QUẢN TRỊ ADMIN PICKLEPRO
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            Quản Lý Yêu Cầu Tư Vấn
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Tiếp nhận yêu cầu tư vấn, phân công xử lý, liên hệ khách hàng và cập nhật phản hồi chính thức
          </p>
        </div>

        <button
          onClick={loadData}
          className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-100 text-gray-600 cursor-pointer transition-colors self-start sm:self-auto"
          title="Làm mới dữ liệu"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-amber-50/80 p-4 rounded-2xl border border-amber-200/80">
          <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">Yêu cầu mới</span>
          <span className="text-2xl font-black text-amber-600 mt-1 block">{countNew}</span>
        </div>
        <div className="bg-sky-50/80 p-4 rounded-2xl border border-sky-200/80">
          <span className="text-[11px] font-bold text-sky-800 uppercase tracking-wider block">Đang xử lý</span>
          <span className="text-2xl font-black text-sky-700 mt-1 block">{countProcessing}</span>
        </div>
        <div className="bg-indigo-50/80 p-4 rounded-2xl border border-indigo-200/80">
          <span className="text-[11px] font-bold text-indigo-800 uppercase tracking-wider block">Đã liên hệ</span>
          <span className="text-2xl font-black text-indigo-700 mt-1 block">{countContacted}</span>
        </div>
        <div className="bg-emerald-50/80 p-4 rounded-2xl border border-emerald-200/80">
          <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">Hoàn thành</span>
          <span className="text-2xl font-black text-emerald-700 mt-1 block">{countCompleted}</span>
        </div>
        <div className="bg-gray-50 p-4 rounded-2xl border border-gray-200">
          <span className="text-[11px] font-bold text-gray-600 uppercase tracking-wider block">Đã hủy</span>
          <span className="text-2xl font-black text-gray-600 mt-1 block">{countCancelled}</span>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo Mã TV, Tên, SĐT, Chủ đề..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          {[
            { id: 'all', label: `Tất cả (${consultations.length})` },
            { id: 'new', label: `Mới (${countNew})` },
            { id: 'processing', label: `Đang xử lý (${countProcessing})` },
            { id: 'contacted', label: `Đã liên hệ (${countContacted})` },
            { id: 'completed', label: `Hoàn thành (${countCompleted})` },
            { id: 'cancelled', label: `Đã hủy (${countCancelled})` }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterStatus(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterStatus === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 font-bold uppercase tracking-wider border-b border-gray-200">
              <tr>
                <th className="py-3.5 px-4">Mã yêu cầu</th>
                <th className="py-3.5 px-4">Khách hàng</th>
                <th className="py-3.5 px-4">Số điện thoại</th>
                <th className="py-3.5 px-4">Chủ đề & Nội dung</th>
                <th className="py-3.5 px-4">Phản hồi Admin</th>
                <th className="py-3.5 px-4">Trạng thái</th>
                <th className="py-3.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((item) => {
                const statusCfg = vklGetTuVanStatusConfig(item.vkl_trang_thai);
                return (
                  <tr key={item.vkl_ma_tu_van} className="hover:bg-gray-50/80 transition-colors">
                    <td className="py-4 px-4 font-black text-emerald-800 whitespace-nowrap">
                      <span className="bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200">
                        {item.vkl_ma_yeu_cau}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-bold text-slate-900">{item.vkl_ho_ten}</div>
                      {item.vkl_email && (
                        <div className="text-[11px] text-gray-400">{item.vkl_email}</div>
                      )}
                    </td>
                    <td className="py-4 px-4 font-bold text-emerald-700 whitespace-nowrap">
                      <a
                        href={`tel:${item.vkl_so_dien_thoai}`}
                        className="inline-flex items-center gap-1 hover:underline"
                        title="Bấm để gọi điện cho khách"
                      >
                        <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{item.vkl_so_dien_thoai}</span>
                      </a>
                    </td>
                    <td className="py-4 px-4 max-w-xs">
                      <div className="font-bold text-slate-800 line-clamp-1">{item.vkl_chu_de}</div>
                      <div className="text-[11px] text-gray-500 line-clamp-2 mt-0.5">
                        {item.vkl_noi_dung}
                      </div>
                    </td>
                    <td className="py-4 px-4 max-w-xs">
                      {item.vkl_phan_hoi ? (
                        <span className="text-[11px] text-gray-700 line-clamp-2">{item.vkl_phan_hoi}</span>
                      ) : (
                        <span className="text-[11px] text-gray-400 italic">Chưa có phản hồi</span>
                      )}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full font-bold text-[11px] border ${statusCfg.color}`}>
                        {statusCfg.label}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openProcessModal(item)}
                          className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg transition-colors cursor-pointer text-xs"
                        >
                          {item.vkl_trang_thai === 'new' ? 'Xử lý & Phản hồi' : 'Cập nhật'}
                        </button>
                        <button
                          onClick={() => handleDelete(item.vkl_ma_tu_van)}
                          className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Xóa yêu cầu"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="text-center py-12 text-gray-500 text-xs">
              Không tìm thấy yêu cầu tư vấn nào phù hợp với bộ lọc.
            </div>
          )}
        </div>
      </div>

      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden my-6 animate-in zoom-in-95 duration-200">
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-amber-400 font-bold uppercase tracking-wider block">
                  XỬ LÝ YÊU CẦU: {editingItem.vkl_ma_yeu_cau}
                </span>
                <h3 className="text-base font-black text-white mt-0.5">
                  Cập Nhật Trạng Thái & Phản Hồi Tư Vấn
                </h3>
              </div>
              <button
                onClick={() => setEditingItem(null)}
                className="p-1.5 text-gray-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProcess} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              <div className="p-3 bg-gray-50 rounded-2xl border border-gray-200 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-500">Khách hàng:</span>
                  <strong className="text-slate-900">{editingItem.vkl_ho_ten}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Số điện thoại:</span>
                  <strong className="text-emerald-700">{editingItem.vkl_so_dien_thoai}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Chủ đề:</span>
                  <span className="text-slate-800 font-semibold">{editingItem.vkl_chu_de}</span>
                </div>
                {editingItem.vkl_noi_dung && (
                  <div className="pt-1 text-gray-700 italic border-t border-gray-200 mt-1">
                    Nội dung: "{editingItem.vkl_noi_dung}"
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-700 block">Trạng thái xử lý *</label>
                <select
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value as TuVanStatus)}
                  className="w-full p-2.5 rounded-xl border border-gray-200 bg-white font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                >
                  <option value="new">Yêu cầu mới (new)</option>
                  <option value="processing">Đang xử lý (processing)</option>
                  <option value="contacted">Đã liên hệ (contacted)</option>
                  <option value="completed">Đã hoàn thành (completed)</option>
                  <option value="cancelled">Đã hủy (cancelled)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Chuyên viên phụ trách (tùy chọn)</label>
                <input
                  type="text"
                  value={specialistNote}
                  onChange={(e) => setSpecialistNote(e.target.value)}
                  placeholder="VD: BS. Nguyễn Hoàng Nam / CSKH PicklePro"
                  className="w-full p-2.5 rounded-xl border border-gray-200 bg-white font-semibold"
                />
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Nội dung phản hồi</label>
                <textarea
                  rows={3}
                  value={adminReply}
                  onChange={(e) => setAdminReply(e.target.value)}
                  placeholder="Nhập kết quả liên hệ, hướng dẫn đặt sân hoặc lý do hủy..."
                  className="w-full p-2.5 rounded-xl border border-gray-200 bg-white outline-none focus:border-emerald-600"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 hover:bg-gray-100 font-bold text-gray-600 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black shadow-md cursor-pointer"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

