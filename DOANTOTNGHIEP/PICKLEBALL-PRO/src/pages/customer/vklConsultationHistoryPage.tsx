import React, { useState, useEffect } from 'react';
import {
  Stethoscope,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  Plus,
  RefreshCw,
  Info
} from 'lucide-react';
import { useVklAuth } from '../../contexts/vklAuthContext';
import { vklApi } from '../../services/vklapi';
import { vklGetTuVanStatusConfig } from '../../utils/vklhelpers';
import { VklTuVan, TuVanStatus } from '../../types/vkltypes';

interface VklConsultationHistoryPageProps {
  onNavigate: (view: string, param?: any) => void;
  onOpenBookingModal: () => void;
}

export const VklConsultationHistoryPage: React.FC<VklConsultationHistoryPageProps> = ({
  onNavigate,
  onOpenBookingModal
}) => {
  const { currentUser, isAuthenticated } = useVklAuth();
  const [consultations, setConsultations] = useState<VklTuVan[]>([]);
  const [filterStatus, setFilterStatus] = useState<'all' | TuVanStatus>('all');

  const loadData = () => {
    if (currentUser) {
      const userList = vklApi.getConsultationsByUser(currentUser.vkl_ma_nguoi_dung, currentUser.vkl_so_dien_thoai);
      setConsultations(userList);
    } else {
      setConsultations(vklApi.getConsultations());
    }
  };

  useEffect(() => {
    loadData();
    const handleUpdate = () => loadData();
    window.addEventListener('picklepro_consultations_updated', handleUpdate);
    return () => window.removeEventListener('picklepro_consultations_updated', handleUpdate);
  }, [currentUser]);

  const filtered = consultations.filter((c) => {
    if (filterStatus === 'all') return true;
    return c.vkl_trang_thai === filterStatus;
  });

  const getStatusBadge = (status: TuVanStatus) => {
    const cfg = vklGetTuVanStatusConfig(status);
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-bold text-xs ${cfg.color}`}>
        {status === 'new' && <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />}
        {(status === 'contacted' || status === 'completed') && <CheckCircle2 className="w-3.5 h-3.5" />}
        {status === 'cancelled' && <XCircle className="w-3.5 h-3.5" />}
        {cfg.label}
      </span>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 pb-24">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-200 pb-6">
        <div>
          <button
            onClick={() => onNavigate('highlights')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-emerald-700 transition-colors mb-2 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Quay lại trang Nổi bật & Dịch vụ</span>
          </button>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-emerald-700 text-white font-bold shadow-md">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                Lịch Sử Tư Vấn & Trị Liệu Thể Thao
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                Theo dõi tiến trình tiếp nhận, xác nhận lịch hẹn và thông tin chuyên gia phục trách
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={loadData}
            className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-600 cursor-pointer transition-colors"
            title="Làm mới danh sách"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={onOpenBookingModal}
            className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Đăng ký lịch tư vấn mới</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'all', label: `Tất cả (${consultations.length})` },
          { id: 'new', label: `Yêu cầu mới (${consultations.filter(c => c.vkl_trang_thai === 'new').length})` },
          { id: 'processing', label: `Đang xử lý (${consultations.filter(c => c.vkl_trang_thai === 'processing').length})` },
          { id: 'contacted', label: `Đã liên hệ (${consultations.filter(c => c.vkl_trang_thai === 'contacted').length})` },
          { id: 'completed', label: `Đã hoàn thành (${consultations.filter(c => c.vkl_trang_thai === 'completed').length})` },
          { id: 'cancelled', label: `Đã hủy (${consultations.filter(c => c.vkl_trang_thai === 'cancelled').length})` }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterStatus(tab.id as any)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filterStatus === tab.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white hover:bg-gray-100 text-gray-600 border border-gray-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filtered.map((item) => (
          <div
            key={item.vkl_ma_tu_van}
            className="bg-white rounded-3xl border border-gray-200/90 p-5 sm:p-6 shadow-xs hover:shadow-md transition-shadow space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2.5">
                <code className="text-sm font-black text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                  {item.vkl_ma_yeu_cau}
                </code>
                <span className="text-xs text-gray-400">
                  Gửi lúc: {new Date(item.vkl_ngay_tao).toLocaleDateString('vi-VN')} {new Date(item.vkl_ngay_tao).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div>{getStatusBadge(item.vkl_trang_thai)}</div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <span className="text-gray-500 w-28 shrink-0">Chủ đề:</span>
                  <strong className="text-slate-900">{item.vkl_chu_de}</strong>
                </div>
                {item.vkl_chuyen_vien && (
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500 w-28 shrink-0">Chuyên viên:</span>
                    <span className="text-slate-800 font-semibold">{item.vkl_chuyen_vien}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 w-28 shrink-0">Khách hàng:</span>
                  <span className="text-slate-900 font-bold">{item.vkl_ho_ten}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 w-28 shrink-0">Số điện thoại:</span>
                  <span className="text-emerald-700 font-bold">{item.vkl_so_dien_thoai}</span>
                </div>
                {item.vkl_email && (
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500 w-28 shrink-0">Email:</span>
                    <span className="text-gray-600">{item.vkl_email}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                {(item.vkl_ngay_mong_muon || item.vkl_khung_gio_mong_muon) && (
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500 w-32 shrink-0">Thời gian mong muốn:</span>
                    <span className="text-slate-800 font-semibold">
                      Lúc <strong className="text-emerald-800 font-mono font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">{item.vkl_khung_gio_mong_muon || '14:00'}</strong> ngày {item.vkl_ngay_mong_muon || 'Sớm nhất'}
                    </span>
                  </div>
                )}
                {item.vkl_noi_dung && (
                  <div className="flex items-start gap-2">
                    <span className="text-gray-500 w-32 shrink-0">Nội dung yêu cầu:</span>
                    <span className="text-gray-700 italic bg-gray-50 p-2.5 rounded-xl border border-gray-100 flex-1">
                      "{item.vkl_noi_dung}"
                    </span>
                  </div>
                )}
              </div>
            </div>

            {item.vkl_phan_hoi && (
              <div className={`p-4 rounded-2xl border text-xs space-y-1.5 ${
                item.vkl_trang_thai === 'cancelled'
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}>
                <div className="flex items-center gap-2 font-black">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>PHẢN HỒI TỪ PICKLEPRO</span>
                </div>
                <p className="text-slate-800 leading-relaxed">{item.vkl_phan_hoi}</p>
              </div>
            )}

            {item.vkl_trang_thai === 'new' && !item.vkl_phan_hoi && (
              <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-[11px] text-amber-900 flex items-center gap-2">
                <Info className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Yêu cầu đang chờ bộ phận CSKH liên hệ qua số điện thoại <strong>{item.vkl_so_dien_thoai}</strong> để hỗ trợ chi tiết.
                </span>
              </div>
            )}
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-12 bg-white rounded-3xl border border-gray-200 p-8 space-y-3">
            <Stethoscope className="w-12 h-12 text-gray-300 mx-auto" />
            <h3 className="text-base font-bold text-gray-700">Chưa có yêu cầu tư vấn nào</h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              Bạn chưa đăng ký lịch tư vấn nào. Hãy nhấn nút bên dưới để đặt lịch khám cơ khớp và trị liệu thể thao miễn phí!
            </p>
            <button
              onClick={onOpenBookingModal}
              className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl transition-all cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Đăng ký tư vấn ngay</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
