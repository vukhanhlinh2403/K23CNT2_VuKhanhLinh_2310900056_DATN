import React, { useState, useEffect } from 'react';
import { MapPin, Phone, Mail, Clock, Award, ShieldCheck, HeartHandshake } from 'lucide-react';
import { vklApi } from '../../services/vklapi';

export const VklFooter: React.FC<{ onNavigate?: (view: string) => void }> = ({ onNavigate }) => {
  const [settings, setSettings] = useState(() => vklApi.getSettings());

  useEffect(() => {
    const handleUpdate = () => setSettings(vklApi.getSettings());
    window.addEventListener('picklepro_settings_updated', handleUpdate);
    return () => window.removeEventListener('picklepro_settings_updated', handleUpdate);
  }, []);

  return (
    <footer className="bg-slate-950 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-slate-800">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white font-black text-xl shadow-md">
                P
              </div>
              <span className="text-2xl font-black tracking-tight text-white">
                Pickle<span className="text-emerald-400">Pro</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Hệ thống sân Pickleball tiêu chuẩn quốc tế số 1 tại Hà Nội. Đặt sân trực tuyến nhanh chóng, hệ thống chiếu sáng đèn LED thi đấu, dịch vụ chuyên nghiệp, cộng đồng thể thao sôi động.
            </p>
            <div className="flex items-center gap-4 text-xs text-slate-400 pt-2">
              <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                <Award className="w-4 h-4" /> Chuẩn USAPA
              </div>
              <div className="flex items-center gap-1.5 text-amber-400 font-semibold">
                <ShieldCheck className="w-4 h-4" /> Thẻ VIP Ưu Đãi
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Liên kết nhanh</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button 
                  onClick={() => onNavigate?.('court-list')} 
                  className="hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  Danh sách 10 Sân PicklePro
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate?.('booking-visual')} 
                  className="hover:text-emerald-400 transition-colors cursor-pointer text-amber-300 font-bold"
                >
                  Đặt lịch theo sân trực quan (Hot)
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate?.('courses')} 
                  className="hover:text-emerald-400 transition-colors cursor-pointer text-emerald-300 font-semibold"
                >
                  Khóa học & Lớp học Pickleball (Mới)
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate?.('highlights')} 
                  className="hover:text-amber-400 transition-colors cursor-pointer text-amber-300 font-semibold"
                >
                  Chương trình & Ưu đãi Nổi bật (Hot)
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate?.('vip')} 
                  className="hover:text-emerald-400 transition-colors cursor-pointer text-emerald-400 font-medium"
                >
                  Đăng ký Thẻ VIP Theo Tuần & Tháng
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate?.('my-bookings')} 
                  className="hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  Tra cứu & Hủy lịch đặt
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Chính sách & Quy định</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>• Trang phục giày đế mềm, giày thể thao bám sàn</li>
              <li>• Hủy lịch hoàn tiền trước 2 giờ trước trận đấu</li>
              <li>• Thanh toán linh hoạt: Trực tuyến VietQR hoặc Tại sân sau khi chơi</li>
              <li>• Giữ sân cố định dành riêng cho hội viên VIP</li>
              <li>• Hỗ trợ tổ chức giải đấu phong trào & doanh nghiệp</li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Địa chỉ & Liên hệ</h4>
            <div className="space-y-2.5 text-xs text-slate-300">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Hotline: <strong className="text-white">{settings.hotline}</strong> (Hỗ trợ 24/7)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Email: contact@picklepro.vn</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Giờ mở cửa: <strong className="text-emerald-400">{settings.openingHours}</strong> hằng ngày</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© 2026 PicklePro - Nền tảng Quản lý & Cho thuê sân Pickleball. All rights reserved.</p>
          <div className="flex items-center gap-2 text-slate-400">
            <HeartHandshake className="w-4 h-4 text-emerald-500" />
            <span>Đồng hành cùng cộng đồng Pickleball Việt Nam phát triển</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
