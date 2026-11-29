import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Check,
  Calendar,
  Phone,
  User,
  Stethoscope,
  Info,
  ArrowRight,
  X
} from 'lucide-react';
import { VklTuVan } from '../../types/vkltypes';

interface VklConsultationSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  consultation: VklTuVan | null;
  onViewHistory?: () => void;
}

export const VklConsultationSuccessModal: React.FC<VklConsultationSuccessModalProps> = ({
  isOpen,
  onClose,
  consultation,
  onViewHistory
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !consultation) return null;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(consultation.vkl_ma_yeu_cau);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden my-6 animate-in zoom-in-95 duration-200">
        <div className="bg-gradient-to-br from-emerald-600 via-teal-700 to-emerald-800 text-white p-6 sm:p-8 text-center relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md text-white flex items-center justify-center mx-auto mb-3 shadow-inner ring-4 ring-white/30">
            <CheckCircle2 className="w-10 h-10 text-amber-300" />
          </div>

          <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            Gửi yêu cầu tư vấn thành công!
          </h3>
          <p className="text-xs sm:text-sm text-emerald-100 mt-1 max-w-sm mx-auto">
            Hệ thống đã ghi nhận thông tin đăng ký tư vấn trị liệu thể thao của quý khách.
          </p>
        </div>

        <div className="p-6 space-y-5">
          <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/90 flex items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
                Mã yêu cầu tư vấn
              </span>
              <div className="flex items-center gap-2 mt-0.5">
                <code className="text-base sm:text-lg font-black text-slate-900 tracking-wider">
                  {consultation.vkl_ma_yeu_cau}
                </code>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="p-1 rounded-lg hover:bg-amber-200/70 text-gray-600 transition-colors cursor-pointer"
                  title="Sao chép mã tra cứu"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-emerald-700" />
                  ) : (
                    <Copy className="w-4 h-4 text-gray-500" />
                  )}
                </button>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
                Trạng thái hiện tại
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 font-black text-xs shadow-xs mt-1">
                <span className="w-2 h-2 rounded-full bg-slate-950 animate-ping" />
                Yêu cầu mới
              </span>
            </div>
          </div>

          <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 text-xs space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <span className="text-gray-500 flex items-center gap-1.5 shrink-0">
                <Stethoscope className="w-3.5 h-3.5 text-emerald-600" />
                Chủ đề tư vấn:
              </span>
              <strong className="text-slate-900 text-right">{consultation.vkl_chu_de}</strong>
            </div>

            {consultation.vkl_chuyen_vien && (
              <div className="flex items-start justify-between gap-2 border-t border-gray-200/60 pt-2">
                <span className="text-gray-500 flex items-center gap-1.5 shrink-0">
                  <User className="w-3.5 h-3.5 text-emerald-600" />
                  Chuyên viên:
                </span>
                <span className="text-slate-800 text-right font-semibold">
                  {consultation.vkl_chuyen_vien}
                </span>
              </div>
            )}

            <div className="flex items-start justify-between gap-2 border-t border-gray-200/60 pt-2">
              <span className="text-gray-500 flex items-center gap-1.5 shrink-0">
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                Số điện thoại đăng ký:
              </span>
              <strong className="text-slate-900 text-right font-bold">
                {consultation.vkl_so_dien_thoai}
              </strong>
            </div>

            {consultation.vkl_ngay_mong_muon && (
              <div className="flex items-start justify-between gap-2 border-t border-gray-200/60 pt-2">
                <span className="text-gray-500 flex items-center gap-1.5 shrink-0">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                  Thời gian mong muốn:
                </span>
                <span className="text-slate-800 text-right font-semibold">
                  Lúc <strong className="text-emerald-700 font-mono font-black">{consultation.vkl_khung_gio_mong_muon || '14:00'}</strong> ngày{' '}
                  <strong>{consultation.vkl_ngay_mong_muon}</strong>
                </span>
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs space-y-2">
            <div className="flex items-center gap-2 text-emerald-900 font-bold">
              <Info className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Thông báo từ phòng tiếp nhận PicklePro Clinic:</span>
            </div>
            <p className="text-emerald-800 leading-relaxed text-[11px] sm:text-xs">
              Chuyên viên y tế sẽ <strong>liên hệ trực tiếp qua số điện thoại {consultation.vkl_so_dien_thoai}</strong> để trao đổi cụ thể về nhu cầu và xác nhận lịch tư vấn chính thức.
            </p>
            <p className="text-amber-900 font-semibold text-[11px] bg-amber-100/70 p-2 rounded-xl border border-amber-200/60">
              ⚠️ Lưu ý: Đây mới là yêu cầu tư vấn được tiếp nhận. <strong>Lịch hẹn chỉ có hiệu lực chính thức sau khi chuyên viên gọi điện xác nhận.</strong>
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md text-center"
            >
              Đã hiểu, quay lại trang chủ
            </button>

            {onViewHistory && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewHistory();
                }}
                className="w-full sm:w-auto py-3 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-300 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Xem lịch sử tư vấn</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
