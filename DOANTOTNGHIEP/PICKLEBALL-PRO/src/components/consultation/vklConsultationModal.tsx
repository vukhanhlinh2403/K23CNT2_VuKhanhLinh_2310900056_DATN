import React, { useState, useEffect } from 'react';
import {
  X,
  Stethoscope,
  User,
  Phone,
  Calendar,
  Clock,
  FileText,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { useVklAuth } from '../../contexts/vklAuthContext';
import { vklApi } from '../../services/vklapi';
import { VklTuVan } from '../../types/vkltypes';

interface VklConsultationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (consultation: VklTuVan) => void;
  initialService?: string;
  initialPromoCode?: string;
}

export const VklConsultationModal: React.FC<VklConsultationModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialService = 'Trung tâm phục hồi & trị liệu thể thao Myrehab Matsuoka',
  initialPromoCode = 'MYREHAB'
}) => {
  const { currentUser } = useVklAuth();

  const [serviceName, setServiceName] = useState(initialService);
  const [specialist, setSpecialist] = useState('BS. Nguyễn Hoàng Nam (Chuyên gia Y học Thể thao)');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [preferredDate, setPreferredDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [selectedTime, setSelectedTime] = useState<string>('14:00');
  const [sliderHour, setSliderHour] = useState<number>(14);
  const [notes, setNotes] = useState('');

  const floatToTimeString = (val: number): string => {
    const h = Math.floor(val);
    const m = Math.round((val - h) * 60);
    const hh = h < 10 ? `0${h}` : `${h}`;
    const mm = m < 10 ? `0${m}` : `${m}`;
    return `${hh}:${mm}`;
  };

  const timeStringToFloat = (timeStr: string): number => {
    if (!timeStr) return 14;
    const parts = timeStr.split(':');
    if (parts.length >= 2) {
      const h = parseInt(parts[0], 10) || 14;
      const m = parseInt(parts[1], 10) || 0;
      return h + (m >= 30 ? 0.5 : 0);
    }
    return 14;
  };

  const getTimePeriodLabel = (timeStr: string) => {
    const hour = parseInt(timeStr.split(':')[0], 10) || 14;
    if (hour < 12) return 'Buổi sáng';
    if (hour < 18) return 'Buổi chiều';
    return 'Buổi tối';
  };

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (currentUser) {
        setFullName(currentUser.vkl_ho_ten || '');
        setPhone(currentUser.vkl_so_dien_thoai || '');
        setEmail(currentUser.vkl_email || '');
      }
      setServiceName(initialService);
      setErrors({});
      setIsSubmitting(false);
    }
  }, [isOpen, currentUser, initialService]);

  if (!isOpen) return null;

  const specialistsList = [
    'BS. Nguyễn Hoàng Nam (Chuyên gia Y học Thể thao - 12 năm KN)',
    'BS. Trần Thu Hà (Chuyên gia Cơ Xương Khớp & Nắn chỉnh Cột sống)',
    'ThS. Vũ Văn Minh (Chuyên viên Phục hồi chức năng & Giãn cơ sâu)',
    'Bác sĩ / Chuyên viên bất kỳ (Hệ thống sắp xếp phù hợp)'
  ];

  const servicesList = [
    'Trung tâm phục hồi & trị liệu thể thao Myrehab Matsuoka',
    'Khám Cơ Xương Khớp & Đánh giá Nguy cơ Chấn thương Pickleball',
    'Trị liệu Giãn cơ sâu chuyên biệt cho Vận động viên',
    'Tư vấn Phác đồ Phục hồi Chức năng sau Chấn thương Thể thao'
  ];

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!fullName.trim()) {
      newErrors.fullName = 'Vui lòng nhập họ và tên của bạn';
    }

    const cleanPhone = phone.trim().replace(/[^0-9]/g, '');
    const phoneRegex = /^(03|05|07|08|09)\d{8}$/;
    if (!cleanPhone) {
      newErrors.phone = 'Vui lòng nhập số điện thoại để chuyên viên liên hệ';
    } else if (!phoneRegex.test(cleanPhone)) {
      newErrors.phone = 'Số điện thoại không hợp lệ (cần 10 chữ số, bắt đầu bằng 03, 05, 07, 08, 09)';
    }

    if (!preferredDate) {
      newErrors.preferredDate = 'Vui lòng chọn ngày mong muốn tư vấn';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const consultation = vklApi.createConsultation({
        userId: currentUser?.vkl_ma_nguoi_dung || null,
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        subject: serviceName,
        content: notes.trim() || `Đăng ký ${serviceName} (${specialist}, dự kiến ${preferredDate} lúc ${selectedTime})`,
        specialistName: specialist,
        preferredDate,
        preferredTimeSlot: selectedTime
      });

      onClose();
      onSuccess(consultation);
    } catch (err: any) {
      setErrors(prev => ({ ...prev, submit: err.message || 'Có lỗi xảy ra khi gửi yêu cầu. Vui lòng thử lại!' }));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 text-white p-5 sm:p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5 mb-2">
            <span className="p-2 rounded-xl bg-amber-400 text-slate-950 shadow-sm font-bold">
              <Stethoscope className="w-5 h-5" />
            </span>
            <span className="text-xs font-black uppercase tracking-wider text-amber-300">
              QUY TRÌNH ĐẶT LỊCH TƯ VẤN & TRỊ LIỆU THỂ THAO
            </span>
          </div>

          <h3 className="text-lg sm:text-xl font-black text-white">
            Đăng Ký Tư Vấn Trị Liệu Thể Thao
          </h3>
          <p className="text-xs text-emerald-100 mt-1">
            Chuyên gia sẽ liên hệ xác nhận lịch hẹn chính thức theo số điện thoại của bạn.
          </p>

          {initialPromoCode && (
            <div className="inline-flex items-center gap-1.5 mt-2.5 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ưu đãi mã [{initialPromoCode}]: Tặng 1 buổi khám cơ khớp & giãn cơ 45 phút</span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-700 flex items-center justify-between">
              <span>1. Dịch vụ muốn tư vấn *</span>
              <span className="text-[11px] text-emerald-700 font-semibold">Chuẩn quốc tế</span>
            </label>
            <select
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold text-gray-900 cursor-pointer"
            >
              {servicesList.map((svc) => (
                <option key={svc} value={svc}>{svc}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-700 block">
              2. Chuyên gia / Bác sĩ phụ trách
            </label>
            <select
              value={specialist}
              onChange={(e) => setSpecialist(e.target.value)}
              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold text-gray-900 cursor-pointer"
            >
              {specialistsList.map((sp) => (
                <option key={sp} value={sp}>{sp}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-700 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-gray-400" />
                <span>Họ và tên *</span>
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ví dụ: Nguyễn Văn An"
                className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border ${
                  errors.fullName ? 'border-rose-500 bg-rose-50/40 ring-1 ring-rose-400' : 'border-gray-200 bg-gray-50'
                } focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold text-gray-900`}
              />
              {errors.fullName && (
                <p className="text-[11px] text-rose-600 font-medium flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{errors.fullName}</span>
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-700 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-gray-400" />
                <span>Số điện thoại *</span>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ví dụ: 0912345678"
                className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border ${
                  errors.phone ? 'border-rose-500 bg-rose-50/40 ring-1 ring-rose-400' : 'border-gray-200 bg-gray-50'
                } focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold text-gray-900`}
              />
              {errors.phone && (
                <p className="text-[11px] text-rose-600 font-medium flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{errors.phone}</span>
                </p>
              )}
            </div>
          </div>

          <div className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-700 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-gray-400" />
                <span>Ngày mong muốn *</span>
              </label>
              <input
                type="date"
                min={new Date().toISOString().split('T')[0]}
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border ${
                  errors.preferredDate ? 'border-rose-500 bg-rose-50/40' : 'border-gray-200 bg-gray-50'
                } focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-semibold text-gray-900 cursor-pointer`}
              />
              {errors.preferredDate && (
                <p className="text-[11px] text-rose-600 font-medium">{errors.preferredDate}</p>
              )}
            </div>

            <div className="bg-emerald-50/80 p-4 rounded-2xl border border-emerald-200/90 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-emerald-700" />
                  <span>Kéo thanh chọn giờ mong muốn</span>
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-emerald-800 bg-white px-2.5 py-0.5 rounded-lg border border-emerald-300 shadow-xs">
                    {getTimePeriodLabel(selectedTime)}
                  </span>
                  <span className="text-sm font-black text-white bg-emerald-700 px-3 py-1 rounded-xl shadow-sm tracking-wider font-mono">
                    {selectedTime}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-bold text-gray-400 font-mono">07:00</span>
                  <input
                    type="range"
                    min={7}
                    max={21.5}
                    step={0.5}
                    value={sliderHour}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setSliderHour(val);
                      setSelectedTime(floatToTimeString(val));
                    }}
                    className="w-full h-2.5 bg-emerald-200 rounded-lg appearance-none cursor-pointer accent-emerald-600 hover:accent-emerald-700"
                  />
                  <span className="text-[11px] font-bold text-gray-400 font-mono">21:30</span>
                </div>
                <div className="flex justify-between text-[10px] text-gray-500 font-mono font-medium px-1">
                  <span>08:00</span>
                  <span>10:00</span>
                  <span>12:00</span>
                  <span className="text-emerald-700 font-bold">14:00</span>
                  <span>16:00</span>
                  <span>18:00</span>
                  <span>20:00</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-emerald-200/60">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-gray-600 font-medium">Hoặc nhập giờ:</span>
                  <input
                    type="time"
                    value={selectedTime}
                    onChange={(e) => {
                      setSelectedTime(e.target.value);
                      setSliderHour(timeStringToFloat(e.target.value));
                    }}
                    className="px-2.5 py-1 bg-white border border-emerald-300 rounded-lg text-xs font-bold text-gray-800 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-gray-400 hidden sm:inline">Gợi ý:</span>
                  {['08:30', '10:00', '14:00', '15:30', '17:30', '19:00'].map((time) => (
                    <button
                      key={time}
                      type="button"
                      onClick={() => {
                        setSelectedTime(time);
                        setSliderHour(timeStringToFloat(time));
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold font-mono transition-all cursor-pointer ${
                        selectedTime === time
                          ? 'bg-emerald-700 text-white shadow-xs scale-105'
                          : 'bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300'
                      }`}
                    >
                      {time}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-700 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-gray-400" />
                <span>Mô tả triệu chứng / Nhu cầu tư vấn</span>
              </span>
              <span className="text-[10px] text-gray-400">Không bắt buộc</span>
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ví dụ: Đau mỏi khớp vai phải sau khi chơi thể thao, cần kiểm tra cơ bắp và tư vấn giãn cơ..."
              className="w-full text-xs sm:text-sm p-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-gray-800"
            />
          </div>

          <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200/80 text-[11px] text-amber-900 space-y-1">
            <div className="flex items-center gap-1.5 font-bold">
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Quy trình bảo đảm & Minh bạch:</span>
            </div>
            <p className="text-amber-800 leading-relaxed">
              Sau khi bấm gửi, hệ thống sẽ lưu yêu cầu ở trạng thái <strong>"Chờ xác nhận"</strong> và tạo mã tra cứu riêng. Chuyên viên sẽ gọi điện thoại trực tiếp để trao đổi và chốt thời gian chính thức.
            </p>
          </div>

          {errors.submit && (
            <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-xs font-bold text-rose-700">
              {errors.submit}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-gray-200 hover:bg-gray-100 text-xs font-bold text-gray-600 cursor-pointer transition-colors"
            >
              Hủy bỏ
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`px-6 py-3 rounded-xl font-black text-xs sm:text-sm uppercase tracking-wider text-slate-950 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-500 hover:to-yellow-500 shadow-md transition-all cursor-pointer flex items-center gap-2 ${
                isSubmitting ? 'opacity-70 cursor-not-allowed' : 'active:scale-95'
              }`}
            >
              <span>{isSubmitting ? 'ĐANG GỬI YÊU CẦU...' : 'GỬI YÊU CẦU TƯ VẤN'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
