import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  DollarSign,
  Phone,
  User,
  ChevronRight,
  Trophy,
  Sparkles,
  MapPin,
  Clock,
  CheckCircle2,
  Flame,
  Crown,
  Check
} from 'lucide-react';
import { VklModal } from '../../components/common/vklModal';
import { VklButton } from '../../components/common/vklButton';
import { useVklAuth } from '../../contexts/vklAuthContext';
import { vklApi } from '../../services/vklapi';

interface VklCoursesPageProps {
  onNavigate: (view: string, param?: any) => void;
  onSelectCourtForBooking?: (court: any, date?: string, time?: string) => void;
}

interface CourseItem {
  id: number;
  clubName: string;
  clubAvatar: string;
  distance: string;
  address: string;
  postTime: string;
  postCaption: string;
  hashtags: string[];
  courseIndex: number;
  courseTitle: string;
  schedule: string;
  priceText: string;
  priceNumber: number;
  hotline: string;
  coachName: string;
  coachTitle: string;
  level: string;
  benefits: string[];
}

export const VklCoursesPage: React.FC<VklCoursesPageProps> = ({
  onNavigate,
}) => {
  const { currentUser, isAuthenticated } = useVklAuth();
  const settings = vklApi.getSettings();

  const [activeTab, setActiveTab] = useState<'courses' | 'events' | 'vip'>('courses');
  const [selectedCourseForRegister, setSelectedCourseForRegister] = useState<CourseItem | null>(null);
  const [registerSuccess, setRegisterSuccess] = useState(false);

  const [studentName, setStudentName] = useState(currentUser?.vkl_ho_ten || '');
  const [studentPhone, setStudentPhone] = useState(currentUser?.vkl_so_dien_thoai || '');
  const [studentLevel, setStudentLevel] = useState('Chưa từng chơi (Người mới bắt đầu)');
  const [studentNote, setStudentNote] = useState('');
  const [registering, setRegistering] = useState(false);
  const [registerError, setRegisterError] = useState('');

  const coursesList: CourseItem[] = [
    {
      id: 1,
      clubName: 'Pick B32 - FLC (Cụm 7sân gần Aeon Mall Hà Đông)',
      clubAvatar: '/images/courts/pickleball_indoor_court.jpg',
      distance: '5.1km',
      address: 'Chung cư B32 Đại Mỗ, P. Đại Mỗ, Nam Từ Liêm, Hà Nội',
      postTime: '21:22 • 01/10/2026',
      postCaption: 'Ưu đãi khoá học tại sân cùng huấn luyện viên chuẩn giáo trình USAPA.',
      hashtags: ['#thongbaokhoahoc', '#academy', '#pickleballvietnam'],
      courseIndex: 1,
      courseTitle: 'Lớp học Pickleball Cơ Bản & Nhập Môn',
      schedule: '08:00 - 10:00 | T2, T3, T4, T5, T6, T7, CN',
      priceText: 'Chỉ từ 2.000.000 đ/Tháng',
      priceNumber: 2000000,
      hotline: '+84 915620700',
      coachName: 'Mr Tiến',
      coachTitle: 'Huấn luyện viên trưởng B32 Academy',
      level: 'Cơ bản',
      benefits: [
        'Nắm vững luật chơi, kỹ thuật Serve, Dink, Drop shot và Third Shot Drop',
        'Miễn phí 100% mượn vợt Carbon 3K và bóng tập chuẩn thi đấu',
        'Có nhóm giao lưu xếp cặp đấu luyện tập mỗi cuối tuần'
      ]
    },
    {
      id: 2,
      clubName: 'NET Sports Center',
      clubAvatar: '/images/courts/pickleball_center_court.jpg',
      distance: '6.1km',
      address: '18 Tam Trinh - Hoàng Mai - Hà Nội (cạnh gara oto)',
      postTime: '14:10 • 12/09/2026',
      postCaption: 'Tham gia khoá học nâng cao cùng huấn luyện viên chuyên nghiệp quốc tế.',
      hashtags: ['#thongbaokhoahoc', '#academy', '#nangcaokynang'],
      courseIndex: 2,
      courseTitle: 'Khoá Học Pickleball Kỹ Thuật Nâng Cao & Chiến Thuật Đôi',
      schedule: '18:00 - 20:00 | Thứ 3, Thứ 5, Thứ 7',
      priceText: 'Chỉ từ 2.800.000 đ/Tháng',
      priceNumber: 2800000,
      hotline: '+84 913315346',
      coachName: 'Master Tuấn',
      coachTitle: 'VĐV Vô Địch Giải Mở Rộng 2025',
      level: 'Nâng cao',
      benefits: [
        'Hoàn thiện phản xạ trên lưới (Kitchen line fast hands battle)',
        'Chiến thuật phối hợp đôi nam, đôi nữ và đôi nam nữ hỗn hợp',
        'Tặng video phân tích chuyển động và lỗi động tác từng học viên'
      ]
    },
    {
      id: 3,
      clubName: 'PicklePro Cụm Sân Trung Tâm Đống Đa',
      clubAvatar: '/images/courts/pickleball_outdoor_court.jpg',
      distance: '1.2km',
      address: settings.address || '123 Đường Láng, Đống Đa, Hà Nội',
      postTime: '09:15 • 15/10/2026',
      postCaption: 'Lớp học hè & cuối tuần dành riêng cho Thanh thiếu niên và Gia đình rèn luyện sức khỏe.',
      hashtags: ['#pickleballkids', '#khoahocgiadinh', '#picklepro'],
      courseIndex: 3,
      courseTitle: 'Lớp Học Pickleball Kids & Gia Đình (Trẻ em & Cha mẹ)',
      schedule: '16:00 - 18:00 | Thứ 7 & Chủ Nhật hàng tuần',
      priceText: 'Chỉ từ 1.800.000 đ/Tháng',
      priceNumber: 1800000,
      hotline: settings.hotline || '0913.315.346',
      coachName: 'Cô Mai & Thầy Dũng',
      coachTitle: 'Chuyên gia sư phạm thể chất trẻ em',
      level: 'Gia đình & Thiếu nhi',
      benefits: [
        'Giúp trẻ em phát triển thể lực toàn diện, giảm thời gian xem điện thoại',
        'Bài tập thiết kế vui nhộn dạng trò chơi tương tác',
        'Ưu đãi giảm 30% cho phụ huynh tập cùng con'
      ]
    }
  ];

  const handleOpenRegister = (course: CourseItem) => {
    setSelectedCourseForRegister(course);
    setRegisterSuccess(false);
    setRegisterError('');
  };

  const handleSubmitRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError('');
    if (!studentName.trim() || !studentPhone.trim()) {
      setRegisterError('Vui lòng nhập họ tên và số điện thoại liên hệ!');
      return;
    }

    setRegistering(true);
    setTimeout(() => {
      setRegistering(false);
      setRegisterSuccess(true);
      // Ghi nhận thông báo vào hệ thống Admin
      vklApi.addNotification({
        title: `Đăng ký khóa học mới: ${selectedCourseForRegister?.courseTitle}`,
        desc: `Học viên: ${studentName} - SĐT: ${studentPhone} (${selectedCourseForRegister?.clubName})`,
        customerName: studentName
      });
    }, 600);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-24">
      <div className="bg-gradient-to-b from-[#0f8a43] to-[#0a6630] text-white px-4 sm:px-6 pt-6 pb-8 shadow-md">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black italic tracking-wider text-white uppercase drop-shadow-sm font-sans">
                KHÁM PHÁ
              </h1>
              <p className="text-xs text-emerald-100 font-medium mt-0.5">
                Các khóa học đào tạo Pickleball, sự kiện thi đấu & đặc quyền ưu đãi
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate('highlights')}
                className="px-3 py-1.5 rounded-full bg-emerald-500/30 hover:bg-emerald-500/50 border border-emerald-300/40 text-xs font-bold text-white flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                <span>Xem Nổi bật</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar pt-2">
            <button
              onClick={() => {
                setActiveTab('vip');
                onNavigate('vip');
              }}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
                activeTab === 'vip'
                  ? 'bg-white text-[#0f8a43] shadow-md shadow-emerald-950/20'
                  : 'bg-white/15 text-white hover:bg-white/25 border border-white/20'
              }`}
            >
              <Crown className="w-4 h-4 text-amber-300" />
              <span>Gói hội viên</span>
            </button>

            <button
              onClick={() => setActiveTab('courses')}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
                activeTab === 'courses'
                  ? 'bg-white text-[#0f8a43] shadow-md shadow-emerald-950/20'
                  : 'bg-white/15 text-white hover:bg-white/25 border border-white/20'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Khóa học</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 -mt-3 space-y-6">
        {coursesList.map((c, index) => (
          <React.Fragment key={c.id}>
            <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-gray-100 space-y-4 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3">
                <img
                  src={c.clubAvatar}
                  alt={c.clubName}
                  className="w-12 h-12 rounded-2xl object-cover border-2 border-emerald-500 shadow-xs shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                    {c.clubName}
                  </h3>
                  <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="text-emerald-700 font-semibold">({c.distance})</span>
                    <span className="truncate">{c.address}</span>
                  </p>
                  <span className="text-[11px] text-gray-400 mt-0.5 block">{c.postTime}</span>
                </div>
              </div>

              <div className="text-xs text-gray-700 space-y-1">
                <p className="font-medium leading-relaxed">{c.postCaption}</p>
                <div className="flex flex-wrap gap-1.5 text-emerald-700 font-bold text-[11px]">
                  {c.hashtags.map((h, i) => (
                    <span key={i}>{h}</span>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border-2 border-emerald-100 bg-[#fbfdfc] p-4.5 sm:p-5 relative space-y-3.5 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#15803d] text-white font-bold text-xs flex items-center justify-center">
                      {c.courseIndex}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#fce7f3] text-[#be185d] font-bold text-xs">
                      Khoá học
                    </span>
                  </div>

                  <div className="w-9 h-9 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shadow-xs">
                    <Trophy className="w-4 h-4" />
                  </div>
                </div>

                <h4 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                  {c.courseTitle}
                </h4>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold">
                    <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{c.schedule}</span>
                  </div>

                  <div className="flex items-center gap-2 text-slate-900">
                    <DollarSign className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold">{c.priceText}</span>
                  </div>

                  <div className="flex items-center gap-2 text-gray-700">
                    <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-mono font-semibold">{c.hotline}</span>
                  </div>
                </div>

                <div className="border-t border-emerald-100 pt-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-gray-500 text-[11px] block">Huấn luyện viên:</span>
                      <strong className="text-slate-900 font-bold">{c.coachName}</strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenRegister(c)}
                    className="font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer bg-emerald-50 hover:bg-emerald-100 px-3.5 py-1.5 rounded-xl transition-colors"
                  >
                    <span>Liên hệ ngay</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {index === 0 && (
              <div className="rounded-3xl overflow-hidden bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-600 text-white p-6 shadow-md relative group">
                <div className="relative z-10 space-y-2 max-w-md">
                  <span className="text-[10px] font-black tracking-widest uppercase bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-full text-white inline-block">
                    Học Viện Thể Thao PicklePro
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-white uppercase italic">
                    PICKLEBALL ACADEMY
                  </h3>
                  <p className="text-xs text-sky-100 leading-relaxed">
                    Tặng ngay 01 buổi test trình độ miễn phí và tư vấn chọn vợt thi đấu phù hợp vóc dáng khi đăng ký tuần này!
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => handleOpenRegister(coursesList[0])}
                      className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs px-5 py-2.5 rounded-full shadow-lg transition-transform hover:scale-105 cursor-pointer flex items-center gap-1.5"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Đăng ký buổi tập thử miễn phí</span>
                    </button>
                  </div>
                </div>

                <div className="absolute right-4 bottom-2 opacity-30 group-hover:opacity-40 transition-opacity pointer-events-none hidden sm:block">
                  <div className="w-36 h-36 rounded-full border-8 border-white flex items-center justify-center">
                    <div className="w-20 h-20 rounded-full bg-white/20" />
                  </div>
                </div>
              </div>
            )}
          </React.Fragment>
        ))}
      </div>

      {selectedCourseForRegister && (
        <VklModal
          isOpen={true}
          onClose={() => setSelectedCourseForRegister(null)}
          title={`ĐĂNG KÝ ${selectedCourseForRegister.courseTitle.toUpperCase()}`}
          subtitle={`${selectedCourseForRegister.clubName} • HLV: ${selectedCourseForRegister.coachName}`}
          maxWidth="lg"
        >
          {registerSuccess ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
                <Check className="w-8 h-8" />
              </div>
              <h4 className="text-xl font-black text-slate-900">
                Đăng Ký Tư Vấn Thành Công!
              </h4>
              <p className="text-xs text-gray-600 max-w-sm mx-auto leading-relaxed">
                Ban huấn luyện tại <strong>{selectedCourseForRegister.clubName}</strong> sẽ liên hệ trực tiếp qua số điện thoại <strong>{studentPhone}</strong> trong vòng 15-30 phút để sắp xếp lịch học thử và xếp lớp phù hợp.
              </p>
              <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-100 text-xs text-emerald-800 font-semibold max-w-xs mx-auto">
                Hotline hỗ trợ trực tiếp: {selectedCourseForRegister.hotline}
              </div>
              <div className="pt-2">
                <VklButton
                  variant="primary"
                  className="w-full py-3"
                  onClick={() => setSelectedCourseForRegister(null)}
                >
                  Xong & Quay lại khóa học
                </VklButton>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitRegister} className="space-y-4 text-xs">
              <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200/80 space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Khóa học:</span>
                  <strong className="text-slate-900">{selectedCourseForRegister.courseTitle}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Thời gian học:</span>
                  <strong className="text-emerald-700">{selectedCourseForRegister.schedule}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Học phí:</span>
                  <strong className="text-amber-800 text-sm font-black">{selectedCourseForRegister.priceText}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Huấn luyện viên:</span>
                  <strong className="text-slate-900">{selectedCourseForRegister.coachName} ({selectedCourseForRegister.coachTitle})</strong>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Họ và tên học viên *</label>
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className="w-full text-xs p-2.5 rounded-xl border border-gray-200 outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Số điện thoại liên hệ (Zalo) *</label>
                  <input
                    type="tel"
                    required
                    value={studentPhone}
                    onChange={(e) => setStudentPhone(e.target.value)}
                    placeholder="0912345678"
                    className="w-full text-xs p-2.5 rounded-xl border border-gray-200 outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Trình độ hiện tại</label>
                  <select
                    value={studentLevel}
                    onChange={(e) => setStudentLevel(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-gray-200 outline-none focus:border-emerald-600 focus:bg-white bg-white font-medium cursor-pointer"
                  >
                    <option value="Chưa từng chơi (Người mới bắt đầu)">Chưa từng chơi (Người mới bắt đầu)</option>
                    <option value="Đã chơi từ 1-3 tháng (Biết luật cơ bản)">Đã chơi từ 1-3 tháng (Biết luật cơ bản)</option>
                    <option value="Đã chơi trên 6 tháng (Muốn nâng cao chiến thuật & thi đấu)">Đã chơi trên 6 tháng (Muốn nâng cao chiến thuật & thi đấu)</option>
                    <option value="Lớp dành cho trẻ em (Dưới 15 tuổi)">Lớp dành cho trẻ em (Dưới 15 tuổi)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Ghi chú & Khung giờ mong muốn</label>
                  <input
                    type="text"
                    value={studentNote}
                    onChange={(e) => setStudentNote(e.target.value)}
                    placeholder="Ví dụ: Muốn học ca sáng các ngày chẵn, cần mượn vợt tập..."
                    className="w-full text-xs p-2.5 rounded-xl border border-gray-200 outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>
              </div>

              {registerError && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold mt-3">
                  {registerError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <VklButton
                  variant="outline"
                  type="button"
                  onClick={() => setSelectedCourseForRegister(null)}
                >
                  Đóng
                </VklButton>
                <VklButton
                  variant="primary"
                  type="submit"
                  loading={registering}
                  icon={<CheckCircle2 className="w-4 h-4" />}
                >
                  Gửi yêu cầu đăng ký
                </VklButton>
              </div>
            </form>
          )}
        </VklModal>
      )}
    </div>
  );
};
