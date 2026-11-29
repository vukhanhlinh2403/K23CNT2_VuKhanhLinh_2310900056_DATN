import {
  VklNguoiDung,
  VklSan,
  VklBangGia,
  VklBaoTriSan,
  VklLichDatSan,
  VklChiTietGiaDatSan,
  VklLichSuDatSan,
  VklChiTietDichVu,
  VklDichVu,
  VklKhuyenMai,
  VklVipPackage,
  VklTuVan
} from '../types/vkltypes';
import { VKL_DEFAULT_PRICING, vklCalculateSlotPricing } from '../utils/vklhelpers';

function getLocalDateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Danh sách các gói VIP đặc quyền Theo Tuần và Theo Tháng
export const VKL_VIP_PACKAGES: VklVipPackage[] = [
  {
    id: 'rookie_week',
    name: 'VIP Tuần Cơ Bản - Rookie Pass',
    badge: 'Tuần Khởi Đầu',
    cycle: 'weekly',
    price: 199000,
    periodText: '/ 7 ngày',
    discountCourtPercent: 10,
    freeHoursPerCycle: 1,
    freeWaterBottles: 2,
    freeEquipments: false,
    fixedSlotReservation: false,
    priorityBookingDays: 3,
    description: 'Thích hợp cho người mới chơi hoặc khách hàng trải nghiệm thử dịch vụ trong tuần.',
    benefits: [
      'Giảm 10% giá thuê tất cả các sân trong 7 ngày',
      'Tặng 01 giờ chơi miễn phí trong tuần',
      'Tặng 02 chai nước điện giải thể thao',
      'Ưu tiên giữ lịch đặt trước 3 ngày',
      'Hỗ trợ đổi/hủy lịch linh hoạt trước 4 tiếng'
    ],
    popular: false,
    colorScheme: {
      bg: 'from-emerald-50 to-teal-50',
      border: 'border-emerald-200',
      text: 'text-emerald-900',
      badgeBg: 'bg-emerald-600 text-white'
    }
  },
  {
    id: 'warrior_week',
    name: 'VIP Tuần Chiến Binh - Warrior Pass',
    badge: 'Tuần Năng Động',
    cycle: 'weekly',
    price: 389000,
    periodText: '/ 7 ngày',
    discountCourtPercent: 20,
    freeHoursPerCycle: 2,
    freeWaterBottles: 5,
    freeEquipments: true,
    fixedSlotReservation: true,
    priorityBookingDays: 5,
    description: 'Dành cho vận động viên và nhóm bạn luyện tập cường độ cao suốt cả tuần.',
    benefits: [
      'Giảm 20% giá thuê sân toàn hệ thống',
      'Tặng 02 giờ chơi sân miễn phí trong tuần',
      'Miễn phí mượn vợt & bóng thi đấu chuẩn USAPA',
      'Tặng 05 chai nước tăng lực/điện giải',
      'Ưu tiên chọn khung giờ vàng (17h - 21h) trước 5 ngày',
      'Được quyền đặt lịch cố định 2 buổi/tuần'
    ],
    popular: true,
    colorScheme: {
      bg: 'from-blue-50 to-indigo-50',
      border: 'border-blue-300',
      text: 'text-blue-900',
      badgeBg: 'bg-blue-600 text-white'
    }
  },
  {
    id: 'silver_month',
    name: 'VIP Tháng Bạc - Silver Member',
    badge: 'Hội Viên Bạc',
    cycle: 'monthly',
    price: 690000,
    periodText: '/ 30 ngày',
    discountCourtPercent: 15,
    freeHoursPerCycle: 4,
    freeWaterBottles: 8,
    freeEquipments: true,
    fixedSlotReservation: true,
    priorityBookingDays: 7,
    description: 'Gói tháng tiết kiệm cho người chơi thường xuyên từ 2-3 buổi/tuần.',
    benefits: [
      'Giảm 15% tiền sân tất cả các ngày trong tháng',
      'Tặng 04 giờ chơi miễn phí trong tháng (trị giá ~360.000đ)',
      'Miễn phí 8 chai nước thể thao cao cấp',
      'Miễn phí thuê bóng và vợt cho cả nhóm',
      'Giữ slot sân cố định 1 buổi/tuần không sợ hết chỗ',
      'Tặng túi đeo chéo thời trang PicklePro'
    ],
    popular: false,
    colorScheme: {
      bg: 'from-slate-50 to-gray-100',
      border: 'border-slate-300',
      text: 'text-slate-900',
      badgeBg: 'bg-slate-700 text-white'
    }
  },
  {
    id: 'gold_month',
    name: 'VIP Tháng Vàng - Gold Member',
    badge: 'Hội Viên Vàng ★ Hot',
    cycle: 'monthly',
    price: 1290000,
    periodText: '/ 30 ngày',
    discountCourtPercent: 25,
    freeHoursPerCycle: 8,
    freeWaterBottles: 16,
    freeEquipments: true,
    fixedSlotReservation: true,
    priorityBookingDays: 14,
    description: 'Lựa chọn hàng đầu cho các tay vợt đam mê và câu lạc bộ rèn luyện thường xuyên.',
    benefits: [
      'Giảm 25% trực tiếp trên mọi hóa đơn thuê sân',
      'Tặng 08 giờ chơi sân miễn phí (tương đương 2 tuần chơi tự do)',
      'Miễn phí toàn bộ dụng cụ thi đấu chính hãng',
      'Giữ cố định 2 buổi/tuần trong suốt 30 ngày',
      'Check-in làn VIP ưu tiên không cần chờ đợi tại quầy',
      'Được 01 buổi cố vấn kỹ thuật bởi HLV chuyên nghiệp'
    ],
    popular: true,
    colorScheme: {
      bg: 'from-amber-50 to-yellow-100',
      border: 'border-amber-400',
      text: 'text-amber-950',
      badgeBg: 'bg-gradient-to-r from-amber-500 to-yellow-500 text-white'
    }
  },
  {
    id: 'diamond_month',
    name: 'VIP Kim Cương - Diamond Pro Club',
    badge: 'Đẳng Cấp Thượng Lưu',
    cycle: 'monthly',
    price: 2190000,
    periodText: '/ 30 ngày',
    discountCourtPercent: 35,
    freeHoursPerCycle: 15,
    freeWaterBottles: 30,
    freeEquipments: true,
    fixedSlotReservation: true,
    priorityBookingDays: 30,
    description: 'Đặc quyền cao cấp nhất dành cho chủ doanh nghiệp, câu lạc bộ và các tuyển thủ chuyên nghiệp.',
    benefits: [
      'Giảm tới 35% không giới hạn mọi dịch vụ tại cụm sân PicklePro',
      'Tặng 15 giờ chơi miễn phí trong tháng (trị giá ~1.500.000đ)',
      'Locker riêng biệt & phòng tắm nóng lạnh VIP cao cấp',
      'Giữ lịch cố định 3 buổi/tuần toàn thời gian',
      'Đặc quyền dẫn thêm 4 khách mời tham gia miễn phí phụ phí',
      'Vé mời tham dự giải PicklePro Championship định kỳ',
      'Nước uống, khăn lạnh và trái cây phục vụ tận sân'
    ],
    popular: false,
    colorScheme: {
      bg: 'from-purple-50 to-pink-50',
      border: 'border-purple-300',
      text: 'text-purple-950',
      badgeBg: 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white'
    }
  }
];

// 4. Bảng giá theo khung giờ & loại ngày (vkl_bang_gia - 6 dòng SQL)
export const VKL_INITIAL_PRICING: VklBangGia[] = VKL_DEFAULT_PRICING;

// 2. Danh sách 10 Sân Pickleball theo đúng SQL vkl_san (đã bỏ vkl_gia_moi_gio)
export const VKL_INITIAL_COURTS: VklSan[] = [
  {
    vkl_ma_san: 1,
    vkl_so_san: 1,
    vkl_ten_san: 'PicklePro Sân 1',
    vkl_dia_chi: '123 Đường Láng, Đống Đa, Hà Nội',
    vkl_mo_ta: 'Sân trong nhà, mặt sân chống trượt, đèn LED tiêu chuẩn USAPA.',
    vkl_loai_san: 'indoor',
    vkl_trang_thai: 'available',
    vkl_hinh_anh: '/images/courts/pickleball_indoor_court.jpg',
    vkl_tien_ich: ['Trong nhà', 'Đèn LED cao cấp', 'Có điều hòa', 'Bãi giữ xe ô tô', 'Phòng thay đồ'],
    vkl_kich_thuoc: '6.1m x 13.4m (Chuẩn quốc tế)'
  },
  {
    vkl_ma_san: 2,
    vkl_so_san: 2,
    vkl_ten_san: 'PicklePro Sân 2',
    vkl_dia_chi: '123 Đường Láng, Đống Đa, Hà Nội',
    vkl_mo_ta: 'Sân trong nhà rộng rãi, có khu vực ghế nghỉ ngơi cho khán giả và người chơi.',
    vkl_loai_san: 'indoor',
    vkl_trang_thai: 'available',
    vkl_hinh_anh: '/images/courts/pickleball_indoor_court.jpg',
    vkl_tien_ich: ['Trong nhà', 'Ghế sofa nghỉ', 'Sạc điện thoại', 'Nước uống tự động', 'Wifi tốc độ cao'],
    vkl_kich_thuoc: '6.1m x 13.4m (Chuẩn quốc tế)'
  },
  {
    vkl_ma_san: 3,
    vkl_so_san: 3,
    vkl_ten_san: 'PicklePro Sân 3',
    vkl_dia_chi: '123 Đường Láng, Đống Đa, Hà Nội',
    vkl_mo_ta: 'Sân ngoài trời thoáng đãng, phù hợp giao lưu cùng bạn bè.',
    vkl_loai_san: 'outdoor',
    vkl_trang_thai: 'available',
    vkl_hinh_anh: '/images/courts/pickleball_outdoor_court.jpg',
    vkl_tien_ich: ['Ngoài trời', 'Gần gũi thiên nhiên', 'Lưới chắn bóng chuyên dụng', 'Bãi đỗ xe máy'],
    vkl_kich_thuoc: '6.1m x 13.4m (Chuẩn quốc tế)'
  },
  {
    vkl_ma_san: 4,
    vkl_so_san: 4,
    vkl_ten_san: 'PicklePro Sân 4',
    vkl_dia_chi: '123 Đường Láng, Đống Đa, Hà Nội',
    vkl_mo_ta: 'Sân tiêu chuẩn trong nhà, trang bị hệ thống chiếu sáng chống chói.',
    vkl_loai_san: 'indoor',
    vkl_trang_thai: 'available',
    vkl_hinh_anh: '/images/courts/pickleball_indoor_court.jpg',
    vkl_tien_ich: ['Trong nhà', 'Camera VAR xem lại', 'Bảng điểm điện tử', 'Trọng tài theo yêu cầu'],
    vkl_kich_thuoc: '6.1m x 13.4m (Chuẩn quốc tế)'
  },
  {
    vkl_ma_san: 5,
    vkl_so_san: 5,
    vkl_ten_san: 'PicklePro Sân 5',
    vkl_dia_chi: '123 Đường Láng, Đống Đa, Hà Nội',
    vkl_mo_ta: 'Sân ngoài trời, không gian thoáng mát tự nhiên.',
    vkl_loai_san: 'outdoor',
    vkl_trang_thai: 'available',
    vkl_hinh_anh: '/images/courts/pickleball_training_court.jpg',
    vkl_tien_ich: ['Ngoài trời', 'Không gian thoáng', 'Quạt mát', 'Bình nước nóng lạnh'],
    vkl_kich_thuoc: '6.1m x 13.4m'
  },
  {
    vkl_ma_san: 6,
    vkl_so_san: 6,
    vkl_ten_san: 'PicklePro Sân 6',
    vkl_dia_chi: '123 Đường Láng, Đống Đa, Hà Nội',
    vkl_mo_ta: 'Sân trong nhà, hệ thống đèn LED hiện đại.',
    vkl_loai_san: 'indoor',
    vkl_trang_thai: 'available',
    vkl_hinh_anh: '/images/courts/pickleball_indoor_court.jpg',
    vkl_tien_ich: ['Trong nhà', 'Đèn LED hiện đại', 'Khu nghỉ có ghế ngồi', 'Nước giải khát'],
    vkl_kich_thuoc: '6.1m x 13.4m'
  },
  {
    vkl_ma_san: 7,
    vkl_so_san: 7,
    vkl_ten_san: 'PicklePro Sân 7',
    vkl_dia_chi: '123 Đường Láng, Đống Đa, Hà Nội',
    vkl_mo_ta: 'Sân trong nhà dành cho các trận thi đấu giao hữu và giải phong trào.',
    vkl_loai_san: 'indoor',
    vkl_trang_thai: 'available',
    vkl_hinh_anh: '/images/courts/pickleball_center_court.jpg',
    vkl_tien_ich: ['Trong nhà', 'Mặt sân cao cấp', 'Hệ thống âm thanh Bluetooth', 'Phòng tắm nóng lạnh'],
    vkl_kich_thuoc: '6.1m x 13.4m'
  },
  {
    vkl_ma_san: 8,
    vkl_so_san: 8,
    vkl_ten_san: 'PicklePro Sân 8',
    vkl_dia_chi: '123 Đường Láng, Đống Đa, Hà Nội',
    vkl_mo_ta: 'Sân ngoài trời, mặt sân chất lượng cao gần khu vực căng-tin.',
    vkl_loai_san: 'outdoor',
    vkl_trang_thai: 'available',
    vkl_hinh_anh: '/images/courts/pickleball_evening_court.jpg',
    vkl_tien_ich: ['Ngoài trời', 'Gần quán cà phê', 'Bàn ghế dã ngoại', 'Khu vực cổ vũ'],
    vkl_kich_thuoc: '6.1m x 13.4m'
  },
  {
    vkl_ma_san: 9,
    vkl_so_san: 9,
    vkl_ten_san: 'PicklePro Sân 9 (VIP Center)',
    vkl_dia_chi: '123 Đường Láng, Đống Đa, Hà Nội',
    vkl_mo_ta: 'Sân trong nhà trung tâm có khu vực chờ nghỉ ngơi rộng rãi.',
    vkl_loai_san: 'indoor',
    vkl_trang_thai: 'available',
    vkl_hinh_anh: '/images/courts/pickleball_center_court.jpg',
    vkl_tien_ich: ['Khán đài 100 chỗ', 'Phòng VIP chờ', 'Hệ thống Livestream 4K', 'Điều hòa 2 chiều'],
    vkl_kich_thuoc: '7.0m x 15.0m (Tiêu chuẩn Grand)'
  },
  {
    vkl_ma_san: 10,
    vkl_so_san: 10,
    vkl_ten_san: 'PicklePro Sân 10',
    vkl_dia_chi: '123 Đường Láng, Đống Đa, Hà Nội',
    vkl_mo_ta: 'Sân tiêu chuẩn trong nhà, phù hợp luyện tập và thi đấu.',
    vkl_loai_san: 'indoor',
    vkl_trang_thai: 'available',
    vkl_hinh_anh: '/images/courts/pickleball_evening_court.jpg',
    vkl_tien_ich: ['Trong nhà', 'Đèn chiếu sáng chuyên dụng', 'Tủ đồ thông minh mã PIN', 'Y tế sơ cứu'],
    vkl_kich_thuoc: '6.1m x 13.4m'
  }
];

// 3. Bảng bảo trì sân (vkl_bao_tri_san - 10 bản ghi lịch sử bảo trì từ SQL mới)
export const VKL_INITIAL_MAINTENANCE: VklBaoTriSan[] = [
  {
    vkl_ma_bao_tri: 1,
    vkl_ma_san: 1,
    vkl_tieu_de: 'Vệ sinh mặt sân',
    vkl_noi_dung: 'Vệ sinh và kiểm tra mặt sân.',
    vkl_thoi_gian_bat_dau: '2025-01-05 06:00:00',
    vkl_thoi_gian_ket_thuc: '2025-01-05 08:00:00',
    vkl_trang_thai: 'completed',
    vkl_nguoi_tao: 1,
    vkl_ngay_tao: '2025-01-05T06:00:00.000Z'
  },
  {
    vkl_ma_bao_tri: 2,
    vkl_ma_san: 2,
    vkl_tieu_de: 'Bảo dưỡng đèn',
    vkl_noi_dung: 'Kiểm tra hệ thống đèn chiếu sáng.',
    vkl_thoi_gian_bat_dau: '2025-01-10 06:00:00',
    vkl_thoi_gian_ket_thuc: '2025-01-10 09:00:00',
    vkl_trang_thai: 'completed',
    vkl_nguoi_tao: 1,
    vkl_ngay_tao: '2025-01-10T06:00:00.000Z'
  },
  {
    vkl_ma_bao_tri: 3,
    vkl_ma_san: 3,
    vkl_tieu_de: 'Sơn vạch sân',
    vkl_noi_dung: 'Sơn lại vạch kẻ sân.',
    vkl_thoi_gian_bat_dau: '2025-01-15 06:00:00',
    vkl_thoi_gian_ket_thuc: '2025-01-15 10:00:00',
    vkl_trang_thai: 'completed',
    vkl_nguoi_tao: 1,
    vkl_ngay_tao: '2025-01-15T06:00:00.000Z'
  },
  {
    vkl_ma_bao_tri: 4,
    vkl_ma_san: 4,
    vkl_tieu_de: 'Kiểm tra lưới',
    vkl_noi_dung: 'Thay và căn chỉnh lưới.',
    vkl_thoi_gian_bat_dau: '2025-01-20 06:00:00',
    vkl_thoi_gian_ket_thuc: '2025-01-20 08:00:00',
    vkl_trang_thai: 'completed',
    vkl_nguoi_tao: 1,
    vkl_ngay_tao: '2025-01-20T06:00:00.000Z'
  },
  {
    vkl_ma_bao_tri: 5,
    vkl_ma_san: 5,
    vkl_tieu_de: 'Xử lý mặt sân',
    vkl_noi_dung: 'Xử lý bề mặt sân ngoài trời.',
    vkl_thoi_gian_bat_dau: '2025-02-01 06:00:00',
    vkl_thoi_gian_ket_thuc: '2025-02-01 10:00:00',
    vkl_trang_thai: 'completed',
    vkl_nguoi_tao: 1,
    vkl_ngay_tao: '2025-02-01T06:00:00.000Z'
  },
  {
    vkl_ma_bao_tri: 6,
    vkl_ma_san: 6,
    vkl_tieu_de: 'Bảo trì quạt thông gió',
    vkl_noi_dung: 'Vệ sinh quạt và hệ thống thông gió.',
    vkl_thoi_gian_bat_dau: '2025-02-05 06:00:00',
    vkl_thoi_gian_ket_thuc: '2025-02-05 08:00:00',
    vkl_trang_thai: 'completed',
    vkl_nguoi_tao: 1,
    vkl_ngay_tao: '2025-02-05T06:00:00.000Z'
  },
  {
    vkl_ma_bao_tri: 7,
    vkl_ma_san: 7,
    vkl_tieu_de: 'Kiểm tra cột lưới',
    vkl_noi_dung: 'Kiểm tra độ chắc chắn cột lưới.',
    vkl_thoi_gian_bat_dau: '2025-02-10 06:00:00',
    vkl_thoi_gian_ket_thuc: '2025-02-10 08:00:00',
    vkl_trang_thai: 'completed',
    vkl_nguoi_tao: 1,
    vkl_ngay_tao: '2025-02-10T06:00:00.000Z'
  },
  {
    vkl_ma_bao_tri: 8,
    vkl_ma_san: 8,
    vkl_tieu_de: 'Vệ sinh khu vực sân',
    vkl_noi_dung: 'Vệ sinh tổng thể khu vực sân.',
    vkl_thoi_gian_bat_dau: '2025-02-15 06:00:00',
    vkl_thoi_gian_ket_thuc: '2025-02-15 09:00:00',
    vkl_trang_thai: 'completed',
    vkl_nguoi_tao: 1,
    vkl_ngay_tao: '2025-02-15T06:00:00.000Z'
  },
  {
    vkl_ma_bao_tri: 9,
    vkl_ma_san: 9,
    vkl_tieu_de: 'Bảo dưỡng nền sân',
    vkl_noi_dung: 'Kiểm tra và bảo dưỡng nền sân.',
    vkl_thoi_gian_bat_dau: '2025-02-20 06:00:00',
    vkl_thoi_gian_ket_thuc: '2025-02-20 10:00:00',
    vkl_trang_thai: 'completed',
    vkl_nguoi_tao: 1,
    vkl_ngay_tao: '2025-02-20T06:00:00.000Z'
  },
  {
    vkl_ma_bao_tri: 10,
    vkl_ma_san: 10,
    vkl_tieu_de: 'Kiểm tra thiết bị',
    vkl_noi_dung: 'Kiểm tra thiết bị phụ trợ.',
    vkl_thoi_gian_bat_dau: '2025-02-25 06:00:00',
    vkl_thoi_gian_ket_thuc: '2025-02-25 08:00:00',
    vkl_trang_thai: 'completed',
    vkl_nguoi_tao: 1,
    vkl_ngay_tao: '2025-02-25T06:00:00.000Z'
  }
];

// 1. Danh sách 10 người dùng theo SQL mới (vkl_nguoi_dung)
export const VKL_INITIAL_USERS: VklNguoiDung[] = [
  {
    vkl_ma_nguoi_dung: 1,
    vkl_ho_ten: 'Quản trị viên PicklePro',
    vkl_email: 'admin@picklepro.vn',
    vkl_so_dien_thoai: '0900000000',
    // Mật khẩu admin khớp với dữ liệu mới trong SQL (admin123456)
    vkl_mat_khau: 'admin123456',
    vkl_vai_tro: 'admin',
    vkl_trang_thai: 'active',
    vkl_ngay_tao: '2026-10-18 08:00:00'
  },
  {
    vkl_ma_nguoi_dung: 2,
    vkl_ho_ten: 'Nguyễn Văn An',
    vkl_email: 'an@example.com',
    vkl_so_dien_thoai: '0912345678',
    vkl_mat_khau: 'KhachHang@123',
    vkl_vai_tro: 'customer',
    vkl_trang_thai: 'active',
    vkl_vip_tier: 'gold_month',
    vkl_vip_expire_date: '2026-12-30',
    vkl_ngay_tao: '2026-10-18 09:30:00'
  },
  {
    vkl_ma_nguoi_dung: 3,
    vkl_ho_ten: 'Trần Thị Bình',
    vkl_email: 'binh@example.com',
    vkl_so_dien_thoai: '0911111111',
    vkl_mat_khau: 'KhachHang@123',
    vkl_vai_tro: 'customer',
    vkl_trang_thai: 'active',
    vkl_vip_tier: 'warrior_week',
    vkl_vip_expire_date: '2026-12-15',
    vkl_ngay_tao: '2026-10-19 14:20:00'
  },
  {
    vkl_ma_nguoi_dung: 4,
    vkl_ho_ten: 'Lê Văn Cường',
    vkl_email: 'cuong@example.com',
    vkl_so_dien_thoai: '0922222222',
    vkl_mat_khau: 'KhachHang@123',
    vkl_vai_tro: 'customer',
    vkl_trang_thai: 'active',
    vkl_ngay_tao: '2026-10-20 11:15:00'
  },
  {
    vkl_ma_nguoi_dung: 5,
    vkl_ho_ten: 'Phạm Thị Dung',
    vkl_email: 'dung@example.com',
    vkl_so_dien_thoai: '0933333333',
    vkl_mat_khau: 'KhachHang@123',
    vkl_vai_tro: 'customer',
    vkl_trang_thai: 'active',
    vkl_ngay_tao: '2026-10-21 16:45:00'
  },
  {
    vkl_ma_nguoi_dung: 6,
    vkl_ho_ten: 'Hoàng Văn Đức',
    vkl_email: 'duc@example.com',
    vkl_so_dien_thoai: '0944444444',
    vkl_mat_khau: 'KhachHang@123',
    vkl_vai_tro: 'customer',
    vkl_trang_thai: 'active',
    vkl_ngay_tao: '2026-10-22 08:30:00'
  },
  {
    vkl_ma_nguoi_dung: 7,
    vkl_ho_ten: 'Vũ Thị Hoa',
    vkl_email: 'hoa@example.com',
    vkl_so_dien_thoai: '0955555555',
    vkl_mat_khau: 'KhachHang@123',
    vkl_vai_tro: 'customer',
    vkl_trang_thai: 'active',
    vkl_ngay_tao: '2026-10-22 10:00:00'
  },
  {
    vkl_ma_nguoi_dung: 8,
    vkl_ho_ten: 'Đỗ Văn Hùng',
    vkl_email: 'hung@example.com',
    vkl_so_dien_thoai: '0966666666',
    vkl_mat_khau: 'KhachHang@123',
    vkl_vai_tro: 'customer',
    vkl_trang_thai: 'active',
    vkl_ngay_tao: '2026-10-23 09:10:00'
  },
  {
    vkl_ma_nguoi_dung: 9,
    vkl_ho_ten: 'Bùi Thị Lan',
    vkl_email: 'lan@example.com',
    vkl_so_dien_thoai: '0977777777',
    vkl_mat_khau: 'KhachHang@123',
    vkl_vai_tro: 'customer',
    vkl_trang_thai: 'active',
    vkl_ngay_tao: '2026-10-23 15:20:00'
  },
  {
    vkl_ma_nguoi_dung: 10,
    vkl_ho_ten: 'Nguyễn Văn Minh',
    vkl_email: 'minh@example.com',
    vkl_so_dien_thoai: '0988888888',
    vkl_mat_khau: 'KhachHang@123',
    vkl_vai_tro: 'customer',
    vkl_trang_thai: 'active',
    vkl_ngay_tao: '2026-10-24 11:00:00'
  }
];

// 9. Danh sách 10 Dịch vụ bổ sung theo đúng SQL mới (DV001 .. DV010)
export const VKL_INITIAL_SERVICES: VklDichVu[] = [
  {
    vkl_ma_dich_vu: 1,
    vkl_ma_dich_vu_code: 'DV001',
    vkl_ten_dich_vu: 'Thuê vợt pickleball',
    vkl_mo_ta: 'Cho thuê một bộ vợt trong buổi chơi.',
    vkl_don_gia: 20000,
    vkl_don_vi: 'bo',
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_dich_vu: 2,
    vkl_ma_dich_vu_code: 'DV002',
    vkl_ten_dich_vu: 'Thuê bóng pickleball',
    vkl_mo_ta: 'Cho thuê một bộ bóng.',
    vkl_don_gia: 10000,
    vkl_don_vi: 'bo',
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_dich_vu: 3,
    vkl_ma_dich_vu_code: 'DV003',
    vkl_ten_dich_vu: 'Nước suối',
    vkl_mo_ta: 'Nước uống đóng chai.',
    vkl_don_gia: 10000,
    vkl_don_vi: 'lan',
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_dich_vu: 4,
    vkl_ma_dich_vu_code: 'DV004',
    vkl_ten_dich_vu: 'Khăn lạnh',
    vkl_mo_ta: 'Khăn lạnh phục vụ tại sân.',
    vkl_don_gia: 5000,
    vkl_don_vi: 'lan',
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_dich_vu: 5,
    vkl_ma_dich_vu_code: 'DV005',
    vkl_ten_dich_vu: 'Thuê giày thể thao',
    vkl_mo_ta: 'Cho thuê giày thể thao.',
    vkl_don_gia: 30000,
    vkl_don_vi: 'bo',
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_dich_vu: 6,
    vkl_ma_dich_vu_code: 'DV006',
    vkl_ten_dich_vu: 'Thuê túi đựng đồ',
    vkl_mo_ta: 'Cho thuê túi đựng dụng cụ.',
    vkl_don_gia: 15000,
    vkl_don_vi: 'lan',
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_dich_vu: 7,
    vkl_ma_dich_vu_code: 'DV007',
    vkl_ten_dich_vu: 'Nước điện giải',
    vkl_mo_ta: 'Nước uống điện giải.',
    vkl_don_gia: 15000,
    vkl_don_vi: 'lan',
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_dich_vu: 8,
    vkl_ma_dich_vu_code: 'DV008',
    vkl_ten_dich_vu: 'Khăn tắm',
    vkl_mo_ta: 'Khăn tắm cho khách hàng.',
    vkl_don_gia: 10000,
    vkl_don_vi: 'lan',
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_dich_vu: 9,
    vkl_ma_dich_vu_code: 'DV009',
    vkl_ten_dich_vu: 'Thuê áo thể thao',
    vkl_mo_ta: 'Cho thuê áo thể thao.',
    vkl_don_gia: 20000,
    vkl_don_vi: 'bo',
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_dich_vu: 10,
    vkl_ma_dich_vu_code: 'DV010',
    vkl_ten_dich_vu: 'Combo vợt và bóng',
    vkl_mo_ta: 'Combo thuê vợt và bóng tiết kiệm.',
    vkl_don_gia: 25000,
    vkl_don_vi: 'bo',
    vkl_trang_thai: 'active'
  }
];

// 5. Danh sách 10 Khuyến mãi theo đúng SQL mới (vkl_khuyen_mai)
export const VKL_INITIAL_PROMOTIONS: VklKhuyenMai[] = [
  {
    vkl_ma_khuyen_mai: 1,
    vkl_ma_khuyen_mai_code: 'PICKLE10',
    vkl_ten_khuyen_mai: 'Giảm 10 phần trăm',
    vkl_mo_ta: 'Giảm 10% cho đơn từ 100.000 đồng.',
    vkl_loai_giam: 'percent',
    vkl_gia_tri: 10,
    vkl_don_toi_thieu: 100000,
    vkl_giam_toi_da: 50000,
    vkl_ngay_bat_dau: '2026-01-01',
    vkl_ngay_ket_thuc: '2027-12-31',
    vkl_so_luong: 200,
    vkl_da_su_dung: 12,
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_khuyen_mai: 2,
    vkl_ma_khuyen_mai_code: 'PICKLE15',
    vkl_ten_khuyen_mai: 'Giảm 15 phần trăm',
    vkl_mo_ta: 'Giảm 15% cho đơn từ 200.000 đồng.',
    vkl_loai_giam: 'percent',
    vkl_gia_tri: 15,
    vkl_don_toi_thieu: 200000,
    vkl_giam_toi_da: 70000,
    vkl_ngay_bat_dau: '2026-01-01',
    vkl_ngay_ket_thuc: '2027-12-31',
    vkl_so_luong: 150,
    vkl_da_su_dung: 8,
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_khuyen_mai: 3,
    vkl_ma_khuyen_mai_code: 'NEWUSER20',
    vkl_ten_khuyen_mai: 'Ưu đãi khách mới',
    vkl_mo_ta: 'Giảm 20% cho khách hàng mới.',
    vkl_loai_giam: 'percent',
    vkl_gia_tri: 20,
    vkl_don_toi_thieu: 100000,
    vkl_giam_toi_da: 50000,
    vkl_ngay_bat_dau: '2026-01-01',
    vkl_ngay_ket_thuc: '2027-06-30',
    vkl_so_luong: 100,
    vkl_da_su_dung: 20,
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_khuyen_mai: 4,
    vkl_ma_khuyen_mai_code: 'GIAM20K',
    vkl_ten_khuyen_mai: 'Giảm trực tiếp 20K',
    vkl_mo_ta: 'Giảm 20.000 đồng cho đơn đặt sân.',
    vkl_loai_giam: 'fixed',
    vkl_gia_tri: 20000,
    vkl_don_toi_thieu: 80000,
    vkl_giam_toi_da: 20000,
    vkl_ngay_bat_dau: '2026-01-01',
    vkl_ngay_ket_thuc: '2027-12-31',
    vkl_so_luong: 300,
    vkl_da_su_dung: 35,
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_khuyen_mai: 5,
    vkl_ma_khuyen_mai_code: 'GIAM30K',
    vkl_ten_khuyen_mai: 'Giảm trực tiếp 30K',
    vkl_mo_ta: 'Giảm 30.000 đồng cho đơn từ 200.000 đồng.',
    vkl_loai_giam: 'fixed',
    vkl_gia_tri: 30000,
    vkl_don_toi_thieu: 200000,
    vkl_giam_toi_da: 30000,
    vkl_ngay_bat_dau: '2026-01-01',
    vkl_ngay_ket_thuc: '2027-12-31',
    vkl_so_luong: 100,
    vkl_da_su_dung: 15,
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_khuyen_mai: 6,
    vkl_ma_khuyen_mai_code: 'WEEKEND10',
    vkl_ten_khuyen_mai: 'Ưu đãi cuối tuần',
    vkl_mo_ta: 'Giảm 10% khi đặt sân cuối tuần.',
    vkl_loai_giam: 'percent',
    vkl_gia_tri: 10,
    vkl_don_toi_thieu: 80000,
    vkl_giam_toi_da: 50000,
    vkl_ngay_bat_dau: '2026-01-01',
    vkl_ngay_ket_thuc: '2027-12-31',
    vkl_so_luong: 200,
    vkl_da_su_dung: 45,
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_khuyen_mai: 7,
    vkl_ma_khuyen_mai_code: 'VIP15',
    vkl_ten_khuyen_mai: 'Ưu đãi hội viên',
    vkl_mo_ta: 'Giảm 15% cho hội viên.',
    vkl_loai_giam: 'percent',
    vkl_gia_tri: 15,
    vkl_don_toi_thieu: 150000,
    vkl_giam_toi_da: 60000,
    vkl_ngay_bat_dau: '2026-01-01',
    vkl_ngay_ket_thuc: '2027-12-31',
    vkl_so_luong: 100,
    vkl_da_su_dung: 10,
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_khuyen_mai: 8,
    vkl_ma_khuyen_mai_code: 'SUMMER25',
    vkl_ten_khuyen_mai: 'Khuyến mãi mùa hè',
    vkl_mo_ta: 'Giảm 25% cho đơn từ 300.000 đồng.',
    vkl_loai_giam: 'percent',
    vkl_gia_tri: 25,
    vkl_don_toi_thieu: 300000,
    vkl_giam_toi_da: 100000,
    vkl_ngay_bat_dau: '2026-05-01',
    vkl_ngay_ket_thuc: '2026-08-31',
    vkl_so_luong: 50,
    vkl_da_su_dung: 50,
    vkl_trang_thai: 'expired'
  },
  {
    vkl_ma_khuyen_mai: 9,
    vkl_ma_khuyen_mai_code: 'GIAM50K',
    vkl_ten_khuyen_mai: 'Giảm trực tiếp 50K',
    vkl_mo_ta: 'Giảm 50.000 đồng cho đơn từ 400.000 đồng.',
    vkl_loai_giam: 'fixed',
    vkl_gia_tri: 50000,
    vkl_don_toi_thieu: 400000,
    vkl_giam_toi_da: 50000,
    vkl_ngay_bat_dau: '2026-01-01',
    vkl_ngay_ket_thuc: '2027-12-31',
    vkl_so_luong: 50,
    vkl_da_su_dung: 5,
    vkl_trang_thai: 'active'
  },
  {
    vkl_ma_khuyen_mai: 10,
    vkl_ma_khuyen_mai_code: 'WELCOME5',
    vkl_ten_khuyen_mai: 'Chào mừng thành viên',
    vkl_mo_ta: 'Giảm 5% cho đơn từ 50.000 đồng.',
    vkl_loai_giam: 'percent',
    vkl_gia_tri: 5,
    vkl_don_toi_thieu: 50000,
    vkl_giam_toi_da: 30000,
    vkl_ngay_bat_dau: '2026-01-01',
    vkl_ngay_ket_thuc: '2027-12-31',
    vkl_so_luong: 500,
    vkl_da_su_dung: 80,
    vkl_trang_thai: 'active'
  }
];

function buildSeedBooking(params: {
  id: number;
  code: string;
  userId: number;
  courtId: number;
  dateStr?: string;
  dateOffset: number;
  start: string;
  end: string;
  targetGroup: string;
  name: string;
  phone: string;
  note: string;
  status: VklLichDatSan['vkl_trang_thai'];
  payStatus: VklLichDatSan['vkl_trang_thai_thanh_toan'];
  payMethod: 'vietqr' | 'cash' | 'bank_transfer';
  promoId?: number | null;
  promoCode?: string | null;
  discountAmount?: number;
  serviceItems?: Array<{ serviceId: number; qty: number }>;
}): {
  booking: VklLichDatSan;
  priceRows: VklChiTietGiaDatSan[];
  historyRow: VklLichSuDatSan;
  serviceRows: VklChiTietDichVu[];
} {
  const date = params.dateStr || getLocalDateOffset(params.dateOffset);
  const pricing = vklCalculateSlotPricing(date, params.start, params.end, VKL_INITIAL_PRICING);

  const serviceRows: VklChiTietDichVu[] = (params.serviceItems || []).map((item, idx) => {
    const srv = VKL_INITIAL_SERVICES.find(s => s.vkl_ma_dich_vu === item.serviceId) || VKL_INITIAL_SERVICES[0];
    return {
      vkl_ma_chi_tiet_dich_vu: params.id * 10 + idx + 1,
      vkl_ma_lich_dat: params.id,
      vkl_ma_dich_vu: srv.vkl_ma_dich_vu,
      vkl_ma_dich_vu_code: srv.vkl_ma_dich_vu_code,
      vkl_ten_dich_vu: srv.vkl_ten_dich_vu,
      vkl_don_vi: srv.vkl_don_vi,
      vkl_so_luong: item.qty,
      vkl_don_gia: srv.vkl_don_gia,
      vkl_thanh_tien: srv.vkl_don_gia * item.qty,
      vkl_ngay_tao: new Date().toISOString()
    };
  });

  const serviceTotal = serviceRows.reduce((s, x) => s + x.vkl_thanh_tien, 0);
  const discount = params.discountAmount ?? 0;
  const grandTotal = Math.max(0, pricing.totalAmount + serviceTotal - discount);

  const priceRows: VklChiTietGiaDatSan[] = pricing.breakdown.map((br, idx) => ({
    vkl_ma_chi_tiet_gia: params.id * 10 + idx + 1,
    vkl_ma_lich_dat: params.id,
    ...br
  }));

  const booking: VklLichDatSan = {
    vkl_ma_lich_dat: params.id,
    vkl_ma_dat_san: params.code,
    vkl_ma_nguoi_dung: params.userId,
    vkl_ma_san: params.courtId,
    vkl_ngay_dat: date,
    vkl_gio_bat_dau: params.start,
    vkl_gio_ket_thuc: params.end,
    vkl_doi_tuong: params.targetGroup,
    vkl_tong_gio: pricing.totalHours,
    vkl_gia_moi_gio: pricing.averageRate,
    vkl_tong_tien: pricing.totalAmount,
    vkl_ma_khuyen_mai: params.promoId ?? null,
    vkl_ma_khuyen_mai_code: params.promoCode ?? null,
    vkl_tien_giam: discount,
    vkl_tien_dich_vu: serviceTotal,
    vkl_tong_thanh_toan: grandTotal,
    vkl_ten_nguoi_dat: params.name,
    vkl_sdt_nguoi_dat: params.phone,
    vkl_ghi_chu: params.note,
    vkl_trang_thai: params.status,
    vkl_trang_thai_thanh_toan: params.payStatus,
    vkl_phuong_thuc_thanh_toan: params.payMethod,
    vkl_dich_vu_kem: serviceRows,
    vkl_chi_tiet_gia: priceRows,
    vkl_ngay_tao: new Date().toISOString()
  };

  const historyRow: VklLichSuDatSan = {
    vkl_ma_lich_su: params.id,
    vkl_ma_lich_dat: params.id,
    vkl_trang_thai_cu: null,
    vkl_trang_thai_moi: params.status,
    vkl_nguoi_thuc_hien: 'system',
    vkl_ghi_chu: params.note || 'Khởi tạo lịch đặt sân theo bảng giá vkl_bang_gia',
    vkl_thoi_gian: new Date().toISOString()
  };

  return { booking, priceRows, historyRow, serviceRows };
}

// 6 & 7. 10 đơn đặt sân và chi tiết dịch vụ khớp với dữ liệu mẫu SQL mới (PP20261205001 .. PP20261205010)
const BUILT_SEEDS = [
  buildSeedBooking({
    id: 1, code: 'PP20261205001', userId: 2, courtId: 1, dateStr: '2026-12-05', dateOffset: 1,
    start: '08:00', end: '09:00', targetGroup: 'Cá nhân',
    name: 'Nguyễn Văn An', phone: '0912345678', note: 'Đặt sân tập luyện.',
    status: 'confirmed', payStatus: 'paid', payMethod: 'vietqr',
    serviceItems: [{ serviceId: 1, qty: 1 }]
  }),
  buildSeedBooking({
    id: 2, code: 'PP20261205002', userId: 3, courtId: 2, dateStr: '2026-12-05', dateOffset: 2,
    start: '08:00', end: '09:00', targetGroup: 'Nhóm bạn',
    name: 'Trần Thị Bình', phone: '0911111111', note: 'Nhóm 4 người.',
    status: 'confirmed', payStatus: 'paid', payMethod: 'bank_transfer',
    serviceItems: [{ serviceId: 2, qty: 1 }]
  }),
  buildSeedBooking({
    id: 3, code: 'PP20261205003', userId: 4, courtId: 3, dateStr: '2026-12-05', dateOffset: 2,
    start: '08:00', end: '09:00', targetGroup: 'Cá nhân',
    name: 'Lê Văn Cường', phone: '0922222222', note: 'Muốn sân ngoài trời.',
    status: 'completed', payStatus: 'paid', payMethod: 'cash',
    serviceItems: [{ serviceId: 3, qty: 2 }]
  }),
  buildSeedBooking({
    id: 4, code: 'PP20261205004', userId: 5, courtId: 4, dateStr: '2026-12-05', dateOffset: 3,
    start: '08:00', end: '09:00', targetGroup: 'Nhóm bạn',
    name: 'Phạm Thị Dung', phone: '0933333333', note: 'Giao lưu cuối tuần.',
    status: 'confirmed', payStatus: 'paid', payMethod: 'vietqr',
    serviceItems: [{ serviceId: 4, qty: 2 }]
  }),
  buildSeedBooking({
    id: 5, code: 'PP20261205005', userId: 6, courtId: 5, dateStr: '2026-12-05', dateOffset: 3,
    start: '08:00', end: '09:00', targetGroup: 'Cá nhân',
    name: 'Hoàng Văn Đức', phone: '0944444444', note: 'Đặt sân và thuê dụng cụ.',
    status: 'pending', payStatus: 'unpaid', payMethod: 'vietqr',
    serviceItems: [{ serviceId: 5, qty: 1 }]
  }),
  buildSeedBooking({
    id: 6, code: 'PP20261205006', userId: 7, courtId: 6, dateStr: '2026-12-05', dateOffset: 4,
    start: '08:00', end: '09:00', targetGroup: 'Nhóm bạn',
    name: 'Vũ Thị Hoa', phone: '0955555555', note: 'Nhóm 6 người.',
    status: 'confirmed', payStatus: 'paid', payMethod: 'cash',
    serviceItems: [{ serviceId: 6, qty: 1 }]
  }),
  buildSeedBooking({
    id: 7, code: 'PP20261205007', userId: 8, courtId: 7, dateStr: '2026-12-05', dateOffset: 4,
    start: '08:00', end: '09:00', targetGroup: 'Cá nhân',
    name: 'Đỗ Văn Hùng', phone: '0966666666', note: 'Đặt sân luyện tập.',
    status: 'cancelled', payStatus: 'refunded', payMethod: 'vietqr',
    serviceItems: [{ serviceId: 7, qty: 1 }]
  }),
  buildSeedBooking({
    id: 8, code: 'PP20261205008', userId: 9, courtId: 8, dateStr: '2026-12-05', dateOffset: 5,
    start: '08:00', end: '09:00', targetGroup: 'Nhóm bạn',
    name: 'Bùi Thị Lan', phone: '0977777777', note: 'Đặt sân giao hữu.',
    status: 'confirmed', payStatus: 'paid', payMethod: 'bank_transfer',
    serviceItems: [{ serviceId: 8, qty: 2 }]
  }),
  buildSeedBooking({
    id: 9, code: 'PP20261205009', userId: 10, courtId: 9, dateStr: '2026-12-05', dateOffset: 5,
    start: '08:00', end: '09:00', targetGroup: 'Cá nhân',
    name: 'Nguyễn Văn Minh', phone: '0988888888', note: 'Đặt sân buổi sáng.',
    status: 'pending', payStatus: 'unpaid', payMethod: 'vietqr',
    serviceItems: [{ serviceId: 9, qty: 1 }]
  }),
  buildSeedBooking({
    id: 10, code: 'PP20261205010', userId: 2, courtId: 10, dateStr: '2026-12-05', dateOffset: 6,
    start: '08:00', end: '09:00', targetGroup: 'Nhóm bạn',
    name: 'Nguyễn Văn An', phone: '0912345678', note: 'Admin hỗ trợ đặt sân.',
    status: 'completed', payStatus: 'paid', payMethod: 'cash',
    serviceItems: [{ serviceId: 10, qty: 1 }]
  })
];

export const VKL_INITIAL_BOOKINGS: VklLichDatSan[] = BUILT_SEEDS.map(s => s.booking);
export const VKL_INITIAL_PRICE_BREAKDOWNS: VklChiTietGiaDatSan[] = BUILT_SEEDS.flatMap(s => s.priceRows);
export const VKL_INITIAL_BOOKING_HISTORY: VklLichSuDatSan[] = BUILT_SEEDS.map(s => s.historyRow);
export const VKL_INITIAL_BOOKING_SERVICES: VklChiTietDichVu[] = BUILT_SEEDS.flatMap(s => s.serviceRows);

// 12. Danh sách 10 yêu cầu tư vấn theo đúng SQL mới (vkl_tu_van: TV001 .. TV010)
export const VKL_INITIAL_CONSULTATIONS: VklTuVan[] = [
  {
    vkl_ma_tu_van: 1,
    vkl_ma_yeu_cau: 'TV001',
    vkl_ma_nguoi_dung: 2,
    vkl_ho_ten: 'Nguyễn Văn An',
    vkl_email: 'an@example.com',
    vkl_so_dien_thoai: '0912345678',
    vkl_chu_de: 'Tư vấn đặt sân',
    vkl_noi_dung: 'Tôi muốn được hướng dẫn cách đặt sân.',
    vkl_trang_thai: 'completed',
    vkl_phan_hoi: 'Nhân viên đã hướng dẫn đặt sân trên website.',
    vkl_ngay_tao: new Date(Date.now() - 10 * 3600 * 1000).toISOString()
  },
  {
    vkl_ma_tu_van: 2,
    vkl_ma_yeu_cau: 'TV002',
    vkl_ma_nguoi_dung: 3,
    vkl_ho_ten: 'Trần Thị Bình',
    vkl_email: 'binh@example.com',
    vkl_so_dien_thoai: '0911111111',
    vkl_chu_de: 'Bảng giá',
    vkl_noi_dung: 'Tôi muốn xem bảng giá thuê sân cuối tuần.',
    vkl_trang_thai: 'contacted',
    vkl_phan_hoi: 'Đã gửi bảng giá và khung giờ.',
    vkl_ngay_tao: new Date(Date.now() - 9 * 3600 * 1000).toISOString()
  },
  {
    vkl_ma_tu_van: 3,
    vkl_ma_yeu_cau: 'TV003',
    vkl_ma_nguoi_dung: 4,
    vkl_ho_ten: 'Lê Văn Cường',
    vkl_email: 'cuong@example.com',
    vkl_so_dien_thoai: '0922222222',
    vkl_chu_de: 'Thuê dụng cụ',
    vkl_noi_dung: 'Sân có cho thuê vợt và bóng không?',
    vkl_trang_thai: 'completed',
    vkl_phan_hoi: 'Có đầy đủ dịch vụ cho thuê dụng cụ.',
    vkl_ngay_tao: new Date(Date.now() - 8 * 3600 * 1000).toISOString()
  },
  {
    vkl_ma_tu_van: 4,
    vkl_ma_yeu_cau: 'TV004',
    vkl_ma_nguoi_dung: 5,
    vkl_ho_ten: 'Phạm Thị Dung',
    vkl_email: 'dung@example.com',
    vkl_so_dien_thoai: '0933333333',
    vkl_chu_de: 'Đăng ký hội viên',
    vkl_noi_dung: 'Tôi muốn tìm hiểu gói hội viên.',
    vkl_trang_thai: 'processing',
    vkl_phan_hoi: null,
    vkl_ngay_tao: new Date(Date.now() - 7 * 3600 * 1000).toISOString()
  },
  {
    vkl_ma_tu_van: 5,
    vkl_ma_yeu_cau: 'TV005',
    vkl_ma_nguoi_dung: 6,
    vkl_ho_ten: 'Hoàng Văn Đức',
    vkl_email: 'duc@example.com',
    vkl_so_dien_thoai: '0944444444',
    vkl_chu_de: 'Đổi lịch',
    vkl_noi_dung: 'Tôi muốn đổi lịch đặt sân sang buổi chiều.',
    vkl_trang_thai: 'new',
    vkl_phan_hoi: null,
    vkl_ngay_tao: new Date(Date.now() - 6 * 3600 * 1000).toISOString()
  },
  {
    vkl_ma_tu_van: 6,
    vkl_ma_yeu_cau: 'TV006',
    vkl_ma_nguoi_dung: 7,
    vkl_ho_ten: 'Vũ Thị Hoa',
    vkl_email: 'hoa@example.com',
    vkl_so_dien_thoai: '0955555555',
    vkl_chu_de: 'Đặt sân nhóm',
    vkl_noi_dung: 'Nhóm tôi có 8 người, cần tư vấn đặt sân.',
    vkl_trang_thai: 'contacted',
    vkl_phan_hoi: 'Đã tư vấn đặt hai sân gần nhau.',
    vkl_ngay_tao: new Date(Date.now() - 5 * 3600 * 1000).toISOString()
  },
  {
    vkl_ma_tu_van: 7,
    vkl_ma_yeu_cau: 'TV007',
    vkl_ma_nguoi_dung: 8,
    vkl_ho_ten: 'Đỗ Văn Hùng',
    vkl_email: 'hung@example.com',
    vkl_so_dien_thoai: '0966666666',
    vkl_chu_de: 'Thanh toán',
    vkl_noi_dung: 'Tôi gặp lỗi khi thanh toán bằng VietQR.',
    vkl_trang_thai: 'processing',
    vkl_phan_hoi: 'Đang kiểm tra giao dịch.',
    vkl_ngay_tao: new Date(Date.now() - 4 * 3600 * 1000).toISOString()
  },
  {
    vkl_ma_tu_van: 8,
    vkl_ma_yeu_cau: 'TV008',
    vkl_ma_nguoi_dung: 9,
    vkl_ho_ten: 'Bùi Thị Lan',
    vkl_email: 'lan@example.com',
    vkl_so_dien_thoai: '0977777777',
    vkl_chu_de: 'Tổ chức giao hữu',
    vkl_noi_dung: 'Tôi muốn tổ chức giao hữu vào cuối tuần.',
    vkl_trang_thai: 'completed',
    vkl_phan_hoi: 'Đã gửi phương án đặt sân.',
    vkl_ngay_tao: new Date(Date.now() - 3 * 3600 * 1000).toISOString()
  },
  {
    vkl_ma_tu_van: 9,
    vkl_ma_yeu_cau: 'TV009',
    vkl_ma_nguoi_dung: 10,
    vkl_ho_ten: 'Nguyễn Văn Minh',
    vkl_email: 'minh@example.com',
    vkl_so_dien_thoai: '0988888888',
    vkl_chu_de: 'Hỗ trợ tài khoản',
    vkl_noi_dung: 'Tôi không đăng nhập được tài khoản.',
    vkl_trang_thai: 'cancelled',
    vkl_phan_hoi: 'Khách đã hủy yêu cầu hỗ trợ.',
    vkl_ngay_tao: new Date(Date.now() - 2 * 3600 * 1000).toISOString()
  },
  {
    vkl_ma_tu_van: 10,
    vkl_ma_yeu_cau: 'TV010',
    vkl_ma_nguoi_dung: null,
    vkl_ho_ten: 'Khách vãng lai',
    vkl_email: 'khachvang@example.com',
    vkl_so_dien_thoai: '0999999999',
    vkl_chu_de: 'Tìm hiểu dịch vụ',
    vkl_noi_dung: 'Tôi muốn tìm hiểu các dịch vụ tại PicklePro.',
    vkl_trang_thai: 'new',
    vkl_phan_hoi: null,
    vkl_ngay_tao: new Date(Date.now() - 1 * 3600 * 1000).toISOString()
  }
];
