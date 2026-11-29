import {
  VklBangGia,
  VklDichVu,
  VklKhuyenMai,
  VklLichDatSan,
  VklNguoiDung,
  VklSan,
  VklTuVan,
} from '../types/vklpicklepro';

// Khởi tạo bảng giá theo vkl_bang_gia
export const INITIAL_PRICING: VklBangGia[] = [
  { vkl_ma_bang_gia: 1, vkl_loai_ngay: 'weekday', vkl_buoi: 'morning', vkl_gio_bat_dau: '06:00:00', vkl_gio_ket_thuc: '12:00:00', vkl_gia_moi_gio: 70000 },
  { vkl_ma_bang_gia: 2, vkl_loai_ngay: 'weekday', vkl_buoi: 'afternoon', vkl_gio_bat_dau: '12:00:00', vkl_gio_ket_thuc: '17:00:00', vkl_gia_moi_gio: 70000 },
  { vkl_ma_bang_gia: 3, vkl_loai_ngay: 'weekday', vkl_buoi: 'evening', vkl_gio_bat_dau: '17:00:00', vkl_gio_ket_thuc: '22:00:00', vkl_gia_moi_gio: 100000 },
  { vkl_ma_bang_gia: 4, vkl_loai_ngay: 'weekend', vkl_buoi: 'morning', vkl_gio_bat_dau: '06:00:00', vkl_gio_ket_thuc: '12:00:00', vkl_gia_moi_gio: 80000 },
  { vkl_ma_bang_gia: 5, vkl_loai_ngay: 'weekend', vkl_buoi: 'afternoon', vkl_gio_bat_dau: '12:00:00', vkl_gio_ket_thuc: '17:00:00', vkl_gia_moi_gio: 80000 },
  { vkl_ma_bang_gia: 6, vkl_loai_ngay: 'weekend', vkl_buoi: 'evening', vkl_gio_bat_dau: '17:00:00', vkl_gio_ket_thuc: '22:00:00', vkl_gia_moi_gio: 100000 },
];

// Khởi tạo người dùng mẫu theo vkl_nguoi_dung
export const INITIAL_USERS: VklNguoiDung[] = [
  { vkl_ma_nguoi_dung: 1, vkl_ho_ten: 'Quan tri vien PicklePro', vkl_email: 'admin@picklepro.vn', vkl_so_dien_thoai: '0900000000', vkl_vai_tro: 'admin', vkl_trang_thai: 'active' },
  { vkl_ma_nguoi_dung: 2, vkl_ho_ten: 'Nguyen Van An', vkl_email: 'an@example.com', vkl_so_dien_thoai: '0912345678', vkl_vai_tro: 'customer', vkl_trang_thai: 'active' },
  { vkl_ma_nguoi_dung: 3, vkl_ho_ten: 'Tran Thi Binh', vkl_email: 'binh@example.com', vkl_so_dien_thoai: '0911111111', vkl_vai_tro: 'customer', vkl_trang_thai: 'active' },
];

// Khởi tạo danh sách 10 sân PicklePro theo vkl_san (không còn cột vkl_gia_moi_gio)
export const INITIAL_COURTS: VklSan[] = [
  { vkl_ma_san: 1, vkl_so_san: 1, vkl_ten_san: 'PicklePro San 1', vkl_dia_chi: '123 Duong Lang, Dong Da, Ha Noi', vkl_mo_ta: 'San trong nha, mat san chong truot, den LED.', vkl_loai_san: 'indoor', vkl_trang_thai: 'available' },
  { vkl_ma_san: 2, vkl_so_san: 2, vkl_ten_san: 'PicklePro San 2', vkl_dia_chi: '123 Duong Lang, Dong Da, Ha Noi', vkl_mo_ta: 'San trong nha rong rai, co khu vuc nghi ngoi.', vkl_loai_san: 'indoor', vkl_trang_thai: 'available' },
  { vkl_ma_san: 3, vkl_so_san: 3, vkl_ten_san: 'PicklePro San 3', vkl_dia_chi: '123 Duong Lang, Dong Da, Ha Noi', vkl_mo_ta: 'San ngoai troi, phu hop giao luu.', vkl_loai_san: 'outdoor', vkl_trang_thai: 'available' },
  { vkl_ma_san: 4, vkl_so_san: 4, vkl_ten_san: 'PicklePro San 4', vkl_dia_chi: '123 Duong Lang, Dong Da, Ha Noi', vkl_mo_ta: 'San tieu chuan, co he thong chieu sang.', vkl_loai_san: 'indoor', vkl_trang_thai: 'available' },
  { vkl_ma_san: 5, vkl_so_san: 5, vkl_ten_san: 'PicklePro San 5', vkl_dia_chi: '123 Duong Lang, Dong Da, Ha Noi', vkl_mo_ta: 'San ngoai troi, khong gian thoang mat.', vkl_loai_san: 'outdoor', vkl_trang_thai: 'available' },
  { vkl_ma_san: 6, vkl_so_san: 6, vkl_ten_san: 'PicklePro San 6', vkl_dia_chi: '123 Duong Lang, Dong Da, Ha Noi', vkl_mo_ta: 'San trong nha, he thong den LED hien dai.', vkl_loai_san: 'indoor', vkl_trang_thai: 'available' },
  { vkl_ma_san: 7, vkl_so_san: 7, vkl_ten_san: 'PicklePro San 7', vkl_dia_chi: '123 Duong Lang, Dong Da, Ha Noi', vkl_mo_ta: 'San danh cho cac tran thi dau giao huu.', vkl_loai_san: 'indoor', vkl_trang_thai: 'available' },
  { vkl_ma_san: 8, vkl_so_san: 8, vkl_ten_san: 'PicklePro San 8', vkl_dia_chi: '123 Duong Lang, Dong Da, Ha Noi', vkl_mo_ta: 'San ngoai troi, mat san chat luong cao.', vkl_loai_san: 'outdoor', vkl_trang_thai: 'available' },
  { vkl_ma_san: 9, vkl_so_san: 9, vkl_ten_san: 'PicklePro San 9', vkl_dia_chi: '123 Duong Lang, Dong Da, Ha Noi', vkl_mo_ta: 'San trong nha co khu vuc cho nghi ngoi.', vkl_loai_san: 'indoor', vkl_trang_thai: 'available' },
  { vkl_ma_san: 10, vkl_so_san: 10, vkl_ten_san: 'PicklePro San 10', vkl_dia_chi: '123 Duong Lang, Dong Da, Ha Noi', vkl_mo_ta: 'San tieu chuan, phu hop luyen tap va thi dau.', vkl_loai_san: 'indoor', vkl_trang_thai: 'available' },
];

export const INITIAL_SERVICES: VklDichVu[] = [
  { vkl_ma_dich_vu: 1, vkl_ma_dich_vu_code: 'DV001', vkl_ten_dich_vu: 'Thue vot', vkl_mo_ta: 'Cho thue vot pickleball', vkl_don_gia: 20000, vkl_don_vi: 'bo', vkl_trang_thai: 'active' },
  { vkl_ma_dich_vu: 2, vkl_ma_dich_vu_code: 'DV002', vkl_ten_dich_vu: 'Thue bong', vkl_mo_ta: 'Cho thue bong pickleball', vkl_don_gia: 10000, vkl_don_vi: 'bo', vkl_trang_thai: 'active' },
  { vkl_ma_dich_vu: 3, vkl_ma_dich_vu_code: 'DV003', vkl_ten_dich_vu: 'Nuoc uong', vkl_mo_ta: 'Nuoc uong dong chai', vkl_don_gia: 10000, vkl_don_vi: 'lan', vkl_trang_thai: 'active' },
];

export const INITIAL_PROMOTIONS: VklKhuyenMai[] = [
  {
    vkl_ma_khuyen_mai: 1,
    vkl_ma_khuyen_mai_code: 'PICKLE10',
    vkl_ten_khuyen_mai: 'Giam 10 phan tram',
    vkl_mo_ta: 'Giam 10% cho don tu 100000 dong',
    vkl_loai_giam: 'percent',
    vkl_gia_tri: 10,
    vkl_don_toi_thieu: 100000,
    vkl_giam_toi_da: 50000,
    vkl_ngay_bat_dau: new Date().toISOString().split('T')[0],
    vkl_ngay_ket_thuc: new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0],
    vkl_so_luong: 100,
    vkl_da_su_dung: 0,
    vkl_trang_thai: 'active',
  },
];

const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
const tomorrowStr = tomorrow.toISOString().split('T')[0];

export const INITIAL_BOOKINGS: VklLichDatSan[] = [
  {
    vkl_ma_lich_dat: 1,
    vkl_ma_dat_san: 'PP-DEMO-001',
    vkl_ma_nguoi_dung: 2,
    vkl_ma_san: 1,
    vkl_ngay_dat: tomorrowStr,
    vkl_gio_bat_dau: '08:00:00',
    vkl_gio_ket_thuc: '10:00:00',
    vkl_doi_tuong: 'Nhom ban',
    vkl_tong_gio: 2.0,
    vkl_gia_moi_gio: 70000,
    vkl_tong_tien: 140000,
    vkl_ma_khuyen_mai: null,
    vkl_tien_giam: 0,
    vkl_tien_dich_vu: 0,
    vkl_tong_thanh_toan: 140000,
    vkl_ten_nguoi_dat: 'Nguyen Van An',
    vkl_sdt_nguoi_dat: '0912345678',
    vkl_ghi_chu: 'Dat san giao luu cung ban be',
    vkl_trang_thai: 'confirmed',
    vkl_trang_thai_thanh_toan: 'unpaid',
  },
];

export const INITIAL_CONSULTATIONS: VklTuVan[] = [
  {
    vkl_ma_tu_van: 1,
    vkl_ma_yeu_cau: 'TV001',
    vkl_ma_nguoi_dung: null,
    vkl_ho_ten: 'Nguyen Van An',
    vkl_email: 'an@example.com',
    vkl_so_dien_thoai: '0912345678',
    vkl_chu_de: 'Tu van dat san',
    vkl_noi_dung: 'Toi muon hoi cach dat san Pickleball.',
    vkl_trang_thai: 'new',
    vkl_phan_hoi: null,
  },
];
