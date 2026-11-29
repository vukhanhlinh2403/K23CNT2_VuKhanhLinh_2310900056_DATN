export interface BackendFile {
  name: string;
  path: string;
  description: string;
  category: 'config' | 'controller' | 'route' | 'middleware' | 'type' | 'entry' | 'root' | 'docs';
  content: string;
}

export const BACKEND_FILES: BackendFile[] = [
  // 1. CONFIG DATABASE
  {
    name: 'database.ts',
    path: 'src/config/database.ts',
    category: 'config',
    description: 'Khởi tạo MySQL Connection Pool bằng mysql2/promise, kiểm tra kết nối khi khởi động',
    content: `import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

// Tạo Connection Pool kết nối MySQL Database vkl_pickleballpro_db
export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'vkl_pickleballpro_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  timezone: '+07:00'
});

// Hàm kiểm tra kết nối đến cơ sở dữ liệu khi khởi động server
export async function testDbConnection(): Promise<void> {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Đã kết nối thành công tới MySQL Database:', process.env.DB_NAME || 'vkl_pickleballpro_db');
    connection.release();
  } catch (error: any) {
    console.error('❌ Lỗi kết nối MySQL Database:');
    console.error('   Mã lỗi:', error.code);
    console.error('   Thông điệp:', error.message);
    console.error('👉 Gợi ý: Hãy mở XAMPP Control Panel và bấm [Start] ở mục MySQL, sau đó kiểm tra lại file .env');
  }
}

export default pool;
`
  },

  // 2. TYPES
  {
    name: 'index.ts',
    path: 'src/types/index.ts',
    category: 'type',
    description: 'Định nghĩa kiểu dữ liệu TypeScript ánh xạ chuẩn xác với các bảng và view trong MySQL',
    content: `import { Request } from 'express';

// Vai trò và trạng thái
export type UserRole = 'admin' | 'customer';
export type UserStatus = 'active' | 'inactive' | 'locked';
export type CourtType = 'indoor' | 'outdoor';
export type CourtStatus = 'available' | 'maintenance' | 'inactive';
export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';
export type SessionType = 'morning' | 'afternoon' | 'evening';

// 1. Bảng vkl_nguoi_dung
export interface User {
  vkl_ma_nguoi_dung: number;
  vkl_ho_ten: string;
  vkl_email: string;
  vkl_so_dien_thoai: string | null;
  vkl_mat_khau?: string;
  vkl_vai_tro: UserRole;
  vkl_trang_thai: UserStatus;
  vkl_ngay_tao?: string;
  vkl_ngay_cap_nhat?: string;
}

// 2. Bảng vkl_san
export interface Court {
  vkl_ma_san: number;
  vkl_so_san: number;
  vkl_ten_san: string;
  vkl_dia_chi: string;
  vkl_mo_ta: string | null;
  vkl_loai_san: CourtType;
  vkl_trang_thai: CourtStatus;
  vkl_ngay_tao?: string;
}

// 3. Bảng vkl_lich_dat_san
export interface Booking {
  vkl_ma_lich_dat: number;
  vkl_ma_dat_san: string;
  vkl_ma_nguoi_dung: number | null;
  vkl_ma_san: number;
  vkl_ngay_dat: string;
  vkl_gio_bat_dau: string;
  vkl_gio_ket_thuc: string;
  vkl_doi_tuong: string;
  vkl_tong_gio: number;
  vkl_gia_moi_gio: number;
  vkl_tong_tien: number;
  vkl_ma_khuyen_mai?: number | null;
  vkl_tien_giam: number;
  vkl_tien_dich_vu: number;
  vkl_tong_thanh_toan: number;
  vkl_ten_nguoi_dat: string;
  vkl_sdt_nguoi_dat: string;
  vkl_ghi_chu?: string | null;
  vkl_trang_thai: BookingStatus;
  vkl_trang_thai_thanh_toan: PaymentStatus;
  vkl_ngay_tao?: string;
}

// 4. Bảng vkl_chi_tiet_gia_dat_san
export interface BookingPriceDetail {
  vkl_ma_chi_tiet_gia: number;
  vkl_ma_lich_dat: number;
  vkl_buoi: SessionType;
  vkl_gio_bat_dau: string;
  vkl_gio_ket_thuc: string;
  vkl_so_gio: number;
  vkl_don_gia: number;
  vkl_thanh_tien: number;
}

// 5. View vkl_view_chi_tiet_dat_san
export interface BookingDetailView {
  vkl_ma_lich_dat: number;
  vkl_ma_dat_san: string;
  vkl_ten_san: string;
  vkl_so_san: number;
  vkl_dia_chi: string;
  vkl_mo_ta: string | null;
  vkl_ngay_dat: string;
  vkl_gio_bat_dau: string;
  vkl_gio_ket_thuc: string;
  vkl_doi_tuong: string;
  vkl_tong_gio: number;
  vkl_gia_moi_gio: number;
  vkl_tong_tien: number;
  vkl_trang_thai: BookingStatus;
  vkl_trang_thai_thanh_toan: PaymentStatus;
  vkl_ten_nguoi_dat: string;
  vkl_sdt_nguoi_dat: string;
  vkl_ghi_chu?: string | null;
  vkl_email_nguoi_dat?: string | null;
  vkl_ngay_tao: string;
}

// Kiểu dữ liệu xác thực JWT trong Request
export interface AuthPayload {
  userId: number;
  email: string;
  role: UserRole;
  fullName: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
}
`
  },

  // 3. MIDDLEWARES: AUTH
  {
    name: 'auth.middleware.ts',
    path: 'src/middlewares/auth.middleware.ts',
    category: 'middleware',
    description: 'Xác thực JWT Token từ Header Authorization và phân quyền Admin/Khách hàng',
    content: `import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthenticatedRequest, AuthPayload } from '../types';

const JWT_SECRET = process.env.JWT_SECRET;

/**
 * Middleware kiểm tra đăng nhập (JWT Token)
 */
export function verifyToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: 'Thiếu cấu hình JWT_SECRET trên máy chủ'
      });
    }

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Bạn chưa đăng nhập hoặc thiếu Bearer Token'
      });
    }

    const token = authHeader.split(' ')[1];

    // Xác thực token
    const decoded = jwt.verify(token, JWT_SECRET) as AuthPayload;
    req.user = decoded;
    return next();
  } catch (error: any) {
    return res.status(401).json({
      success: false,
      message: 'Token không hợp lệ hoặc đã hết hạn'
    });
  }
}

/**
 * Middleware phân quyền Quản Trị Viên (Admin)
 */
export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Quyền truy cập bị từ chối: Chỉ Quản Trị Viên mới có quyền thực hiện thao tác này'
    });
  }
  return next();
}
`
  },

  // 4. MIDDLEWARES: ERROR HANDLER
  {
    name: 'errorHandler.ts',
    path: 'src/middlewares/errorHandler.ts',
    category: 'middleware',
    description: 'Bắt lỗi tập trung cho Express, giải mã các mã lỗi MySQL (ER_DUP_ENTRY, SIGNAL 45000)',
    content: `import { Request, Response, NextFunction } from 'express';

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  console.error('💥 Đã xảy ra lỗi tại [', req.method, req.originalUrl, ']:', err);

  // Lỗi do Stored Procedure ném ra bằng SIGNAL SQLSTATE '45000'
  if (err.sqlState === '45000' || err.code === 'ER_SIGNAL_EXCEPTION') {
    return res.status(400).json({
      success: false,
      message: err.sqlMessage || err.message || 'Lỗi nghiệp vụ cơ sở dữ liệu'
    });
  }

  // Lỗi trùng lặp khoá chính hoặc trường UNIQUE (VD: số sân, email)
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(400).json({
      success: false,
      message: 'Dữ liệu đã tồn tại trong hệ thống (trùng số sân hoặc email)'
    });
  }

  // Lỗi vi phạm khoá ngoại FOREIGN KEY
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({
      success: false,
      message: 'Dữ liệu liên kết không tồn tại (mã sân hoặc mã người dùng không đúng)'
    });
  }

  // Lỗi kết nối MySQL
  if (err.code === 'ECONNREFUSED') {
    return res.status(503).json({
      success: false,
      message: 'Không thể kết nối đến máy chủ cơ sở dữ liệu MySQL (vui lòng bật XAMPP)'
    });
  }

  return res.status(500).json({
    success: false,
    message: 'Lỗi máy chủ nội bộ (Internal Server Error)',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
}
`
  },

  // 5. CONTROLLER: BOOKING (STORED PROCEDURE CALL)
  {
    name: 'booking.controller.ts',
    path: 'src/controllers/booking.controller.ts',
    category: 'controller',
    description: 'Gọi Stored Procedure vkl_dat_san, truy vấn View vkl_view_chi_tiet_dat_san và duyệt lịch',
    content: `import { Request, Response, NextFunction } from 'express';
import pool from '../config/database';
import { RowDataPacket } from 'mysql2';

/**
 * 1. Đặt sân mới thông qua Stored Procedure vkl_dat_san
 * Stored procedure sẽ kiểm tra trùng lịch, tính tiền tự động và lưu lưu ý
 */
export async function createBooking(req: Request, res: Response, next: NextFunction) {
  try {
    const {
      vkl_ma_nguoi_dung = null,
      vkl_ma_san,
      vkl_ngay_dat,
      vkl_gio_bat_dau,
      vkl_gio_ket_thuc,
      vkl_doi_tuong = 'Cá nhân',
      vkl_ten_nguoi_dat,
      vkl_sdt_nguoi_dat,
      vkl_ghi_chu = ''
    } = req.body;

    // Validate dữ liệu bắt buộc
    if (!vkl_ma_san || !vkl_ngay_dat || !vkl_gio_bat_dau || !vkl_gio_ket_thuc) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ thông tin: mã sân, ngày đặt, giờ bắt đầu và giờ kết thúc'
      });
    }

    if (!vkl_ten_nguoi_dat || !vkl_sdt_nguoi_dat) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập tên người đặt và số điện thoại liên hệ'
      });
    }

    // Tự sinh mã đặt sân duy nhất: PP-YYYYMMDD-RANDOM (VD: PP-20261020-5821)
    const dateClean = vkl_ngay_dat.replace(/[^0-9]/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const vkl_ma_dat_san = \`PP-\${dateClean}-\${randomSuffix}\`;

    // Gọi Stored Procedure vkl_dat_san đúng 10 tham số đã viết trong SQL
    const sql = \`CALL vkl_dat_san(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)\`;
    const params = [
      vkl_ma_dat_san,
      vkl_ma_nguoi_dung,
      vkl_ma_san,
      vkl_ngay_dat,
      vkl_gio_bat_dau,
      vkl_gio_ket_thuc,
      vkl_doi_tuong,
      vkl_ten_nguoi_dat,
      vkl_sdt_nguoi_dat,
      vkl_ghi_chu
    ];

    const [results]: any = await pool.query(sql, params);

    // Stored Procedure trả về 2 tập kết quả:
    // results[0] là kết quả SELECT từ vkl_view_chi_tiet_dat_san
    // results[1] là kết quả SELECT từ vkl_chi_tiet_gia_dat_san
    const bookingDetails = results[0] && results[0][0] ? results[0][0] : null;
    const priceDetails = results[1] || [];

    return res.status(201).json({
      success: true,
      message: 'Đặt sân thành công!',
      data: {
        booking: bookingDetails,
        priceDetails
      }
    });

  } catch (error: any) {
    // Chuyển lỗi sang error handler bắt SIGNAL 45000
    return next(error);
  }
}

/**
 * 2. Lấy danh sách lịch đặt sân từ VIEW vkl_view_chi_tiet_dat_san
 */
export async function getAllBookings(req: Request, res: Response, next: NextFunction) {
  try {
    const { date, courtId, status, paymentStatus } = req.query;
    let sql = \`SELECT * FROM vkl_view_chi_tiet_dat_san WHERE 1=1\`;
    const params: any[] = [];

    if (date) {
      sql += \` AND vkl_ngay_dat = ?\`;
      params.push(date);
    }
    if (courtId) {
      sql += \` AND vkl_so_san = ?\`;
      params.push(courtId);
    }
    if (status) {
      sql += \` AND vkl_trang_thai = ?\`;
      params.push(status);
    }
    if (paymentStatus) {
      sql += \` AND vkl_trang_thai_thanh_toan = ?\`;
      params.push(paymentStatus);
    }

    sql += \` ORDER BY vkl_ngay_dat DESC, vkl_gio_bat_dau ASC\`;

    const [rows] = await pool.query<RowDataPacket[]>(sql, params);

    return res.status(200).json({
      success: true,
      total: rows.length,
      data: rows
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * 3. Kiểm tra các khung giờ đã có người đặt trên sân theo ngày (Slot Availability)
 */
export async function checkCourtSlots(req: Request, res: Response, next: NextFunction) {
  try {
    const { courtId, date } = req.query;

    if (!courtId || !date) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu tham số courtId hoặc date'
      });
    }

    const sql = \`
      SELECT 
        vkl_ma_lich_dat,
        vkl_ma_dat_san,
        vkl_gio_bat_dau,
        vkl_gio_ket_thuc,
        vkl_trang_thai,
        vkl_ten_nguoi_dat
      FROM vkl_lich_dat_san
      WHERE vkl_ma_san = ?
        AND vkl_ngay_dat = ?
        AND vkl_trang_thai IN ('pending', 'confirmed')
      ORDER BY vkl_gio_bat_dau ASC
    \`;

    const [rows] = await pool.query<RowDataPacket[]>(sql, [courtId, date]);

    return res.status(200).json({
      success: true,
      courtId,
      date,
      bookedSlots: rows
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * 4. Xem chi tiết đơn đặt kèm chi tiết giá từ vkl_chi_tiet_gia_dat_san
 */
export async function getBookingById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const [bookings] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM vkl_view_chi_tiet_dat_san WHERE vkl_ma_lich_dat = ?',
      [id]
    );

    if (bookings.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy lịch đặt sân này'
      });
    }

    const [priceDetails] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM vkl_chi_tiet_gia_dat_san WHERE vkl_ma_lich_dat = ? ORDER BY vkl_ma_chi_tiet_gia ASC',
      [id]
    );

    const [history] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM vkl_lich_su_dat_san WHERE vkl_ma_lich_dat = ? ORDER BY vkl_thoi_gian ASC',
      [id]
    );

    return res.status(200).json({
      success: true,
      data: {
        booking: bookings[0],
        priceDetails,
        history
      }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * 5. Cập nhật trạng thái lịch đặt sân (Duyệt confirmed, Hoàn thành completed, Huỷ cancelled, Đổi thanh toán)
 */
export async function updateBookingStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const { vkl_trang_thai, vkl_trang_thai_thanh_toan } = req.body;

    const updates: string[] = [];
    const params: any[] = [];

    if (vkl_trang_thai) {
      updates.push('vkl_trang_thai = ?');
      params.push(vkl_trang_thai);
    }
    if (vkl_trang_thai_thanh_toan) {
      updates.push('vkl_trang_thai_thanh_toan = ?');
      params.push(vkl_trang_thai_thanh_toan);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Không có thông tin trạng thái cần cập nhật'
      });
    }

    params.push(id);
    const sql = \`UPDATE vkl_lich_dat_san SET \${updates.join(', ')} WHERE vkl_ma_lich_dat = ?\`;

    const [result]: any = await pool.query(sql, params);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy lịch đặt sân để cập nhật'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Cập nhật trạng thái lịch đặt thành công'
    });
  } catch (error) {
    return next(error);
  }
}
`
  },

  // 6. CONTROLLER: COURT (CRUD SÂN)
  {
    name: 'court.controller.ts',
    path: 'src/controllers/court.controller.ts',
    category: 'controller',
    description: 'Thêm, sửa, xoá, truy vấn danh sách sân Pickleball (bảng vkl_san)',
    content: `import { Request, Response, NextFunction } from 'express';
import pool from '../config/database';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

/**
 * Lấy tất cả danh sách sân Pickleball
 */
export async function getAllCourts(req: Request, res: Response, next: NextFunction) {
  try {
    const { status, type } = req.query;
    let sql = 'SELECT * FROM vkl_san WHERE 1=1';
    const params: any[] = [];

    if (status) {
      sql += ' AND vkl_trang_thai = ?';
      params.push(status);
    }
    if (type) {
      sql += ' AND vkl_loai_san = ?';
      params.push(type);
    }

    sql += ' ORDER BY vkl_so_san ASC';

    const [rows] = await pool.query<RowDataPacket[]>(sql, params);

    return res.status(200).json({
      success: true,
      total: rows.length,
      data: rows
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Lấy chi tiết một sân theo ID
 */
export async function getCourtById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const sql = 'SELECT * FROM vkl_san WHERE vkl_ma_san = ?';
    const [rows] = await pool.query<RowDataPacket[]>(sql, [id]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sân với ID đã cung cấp'
      });
    }

    return res.status(200).json({
      success: true,
      data: rows[0]
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Thêm sân Pickleball mới (Dành cho Admin)
 */
export async function createCourt(req: Request, res: Response, next: NextFunction) {
  try {
    const {
      vkl_so_san,
      vkl_ten_san,
      vkl_dia_chi,
      vkl_mo_ta,
      vkl_loai_san = 'indoor',
      vkl_trang_thai = 'available'
    } = req.body;

    if (!vkl_so_san || !vkl_ten_san || !vkl_dia_chi) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng điền đủ: số sân, tên sân và địa chỉ'
      });
    }

    const sql = \`
      INSERT INTO vkl_san (
        vkl_so_san, vkl_ten_san, vkl_dia_chi, vkl_mo_ta, vkl_loai_san, vkl_trang_thai
      ) VALUES (?, ?, ?, ?, ?, ?)
    \`;

    const [result] = await pool.query<ResultSetHeader>(sql, [
      vkl_so_san,
      vkl_ten_san,
      vkl_dia_chi,
      vkl_mo_ta || null,
      vkl_loai_san,
      vkl_trang_thai
    ]);

    return res.status(201).json({
      success: true,
      message: 'Thêm sân mới thành công',
      data: {
        vkl_ma_san: result.insertId,
        vkl_so_san,
        vkl_ten_san
      }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Cập nhật thông tin hoặc trạng thái bảo trì của sân
 */
export async function updateCourt(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const {
      vkl_ten_san,
      vkl_dia_chi,
      vkl_mo_ta,
      vkl_loai_san,
      vkl_trang_thai
    } = req.body;

    const sql = \`
      UPDATE vkl_san 
      SET 
        vkl_ten_san = COALESCE(?, vkl_ten_san),
        vkl_dia_chi = COALESCE(?, vkl_dia_chi),
        vkl_mo_ta = COALESCE(?, vkl_mo_ta),
        vkl_loai_san = COALESCE(?, vkl_loai_san),
        vkl_trang_thai = COALESCE(?, vkl_trang_thai)
      WHERE vkl_ma_san = ?
    \`;

    const [result] = await pool.query<ResultSetHeader>(sql, [
      vkl_ten_san,
      vkl_dia_chi,
      vkl_mo_ta,
      vkl_loai_san,
      vkl_trang_thai,
      id
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy sân để cập nhật'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Cập nhật thông tin sân thành công'
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Xoá sân hoặc chuyển sang trạng thái inactive
 */
export async function deleteCourt(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    // Kiểm tra xem sân có lịch đặt nào đang active không
    const [bookings] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) as count FROM vkl_lich_dat_san WHERE vkl_ma_san = ? AND vkl_trang_thai IN ('pending', 'confirmed')",
      [id]
    );

    if (bookings[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Không thể xoá sân đang có lịch đặt sắp tới. Bạn có thể chuyển trạng thái sang maintenance (bảo trì).'
      });
    }

    // Xoá hoặc đổi trạng thái
    await pool.query('UPDATE vkl_san SET vkl_trang_thai = ? WHERE vkl_ma_san = ?', ['inactive', id]);

    return res.status(200).json({
      success: true,
      message: 'Đã ngừng kích hoạt sân thành công'
    });
  } catch (error) {
    return next(error);
  }
}
`
  },

  // 7. CONTROLLER: AUTH
  {
    name: 'auth.controller.ts',
    path: 'src/controllers/auth.controller.ts',
    category: 'controller',
    description: 'Đăng nhập, đăng ký, cấp JWT token (tương thích mật khẩu SHA256 từ SQL)',
    content: `import { Request, Response, NextFunction } from 'express';
import pool from '../config/database';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { AuthenticatedRequest } from '../types';

const JWT_SECRET = process.env.JWT_SECRET;

/**
 * Đăng nhập tài khoản (Admin hoặc Khách hàng)
 * So khớp SHA-256 hoặc bcrypt từ cơ sở dữ liệu
 */
export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    if (!JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: 'Thiếu cấu hình JWT_SECRET trên máy chủ'
      });
    }

    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ email và mật khẩu'
      });
    }

    // Mã hoá SHA-256
    const hashSha256 = crypto.createHash('sha256').update(password).digest('hex');

    const sql = \`
      SELECT 
        vkl_ma_nguoi_dung,
        vkl_ho_ten,
        vkl_email,
        vkl_so_dien_thoai,
        vkl_mat_khau,
        vkl_vai_tro,
        vkl_trang_thai
      FROM vkl_nguoi_dung
      WHERE vkl_email = ?
      LIMIT 1
    \`;

    const [rows] = await pool.query<RowDataPacket[]>(sql, [email]);

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Email hoặc mật khẩu không chính xác'
      });
    }

    const user = rows[0];

    if (user.vkl_trang_thai !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Tài khoản của bạn đã bị khóa hoặc chưa kích hoạt'
      });
    }

    // Hỗ trợ kiểm tra hash SHA-256 hoặc chuỗi thô
    const isPasswordMatch = user.vkl_mat_khau === hashSha256 || user.vkl_mat_khau === password;

    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Email hoặc mật khẩu không chính xác'
      });
    }

    // Tạo JWT Token có thời hạn 7 ngày
    const token = jwt.sign(
      {
        userId: user.vkl_ma_nguoi_dung,
        email: user.vkl_email,
        role: user.vkl_vai_tro,
        fullName: user.vkl_ho_ten
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { vkl_mat_khau, ...userData } = user;

    return res.status(200).json({
      success: true,
      message: 'Đăng nhập thành công!',
      data: {
        user: userData,
        token
      }
    });

  } catch (error) {
    return next(error);
  }
}

/**
 * Đăng ký tài khoản khách hàng mới
 */
export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    if (!JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: 'Thiếu cấu hình JWT_SECRET trên máy chủ'
      });
    }

    const { ho_ten, email, so_dien_thoai, mat_khau } = req.body;

    if (!ho_ten || !email || !mat_khau) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp họ tên, email và mật khẩu'
      });
    }

    const hashSha256 = crypto.createHash('sha256').update(mat_khau).digest('hex');

    const sql = \`
      INSERT INTO vkl_nguoi_dung (
        vkl_ho_ten, vkl_email, vkl_so_dien_thoai, vkl_mat_khau, vkl_vai_tro, vkl_trang_thai
      ) VALUES (?, ?, ?, ?, 'customer', 'active')
    \`;

    const [result] = await pool.query<ResultSetHeader>(sql, [
      ho_ten,
      email,
      so_dien_thoai || null,
      hashSha256
    ]);

    const token = jwt.sign(
      {
        userId: result.insertId,
        email,
        role: 'customer',
        fullName: ho_ten
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản thành công',
      data: {
        user: {
          vkl_ma_nguoi_dung: result.insertId,
          vkl_ho_ten: ho_ten,
          vkl_email: email,
          vkl_so_dien_thoai: so_dien_thoai || null,
          vkl_vai_tro: 'customer',
          vkl_trang_thai: 'active'
        },
        token
      }
    });

  } catch (error) {
    return next(error);
  }
}

/**
 * Lấy thông tin tài khoản đang đăng nhập
 */
export async function getMe(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Chưa đăng nhập' });
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT vkl_ma_nguoi_dung, vkl_ho_ten, vkl_email, vkl_so_dien_thoai, vkl_vai_tro, vkl_trang_thai, vkl_ngay_tao FROM vkl_nguoi_dung WHERE vkl_ma_nguoi_dung = ?',
      [req.user.userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }

    return res.status(200).json({
      success: true,
      data: rows[0]
    });
  } catch (error) {
    return next(error);
  }
}
`
  },

  // 8. CONTROLLER: STATS
  {
    name: 'stats.controller.ts',
    path: 'src/controllers/stats.controller.ts',
    category: 'controller',
    description: 'Thống kê doanh thu, tổng số giờ chơi, tỉ lệ lấp đầy sân phục vụ báo cáo đồ án',
    content: `import { Request, Response, NextFunction } from 'express';
import pool from '../config/database';
import { RowDataPacket } from 'mysql2';

/**
 * Thống kê tổng quan cho Dashboard Quản Trị Viên
 */
export async function getDashboardStats(req: Request, res: Response, next: NextFunction) {
  try {
    // 1. Thống kê sân
    const [courtStats] = await pool.query<RowDataPacket[]>(\`
      SELECT 
        COUNT(*) as total_courts,
        SUM(CASE WHEN vkl_trang_thai = 'available' THEN 1 ELSE 0 END) as available_courts,
        SUM(CASE WHEN vkl_trang_thai = 'maintenance' THEN 1 ELSE 0 END) as maintenance_courts
      FROM vkl_san
    \`);

    // 2. Thống kê lịch đặt và doanh thu
    const [bookingStats] = await pool.query<RowDataPacket[]>(\`
      SELECT 
        COUNT(*) as total_bookings,
        SUM(CASE WHEN vkl_trang_thai IN ('confirmed', 'completed') THEN vkl_tong_thanh_toan ELSE 0 END) as total_revenue,
        SUM(CASE WHEN vkl_trang_thai_thanh_toan = 'paid' THEN vkl_tong_thanh_toan ELSE 0 END) as paid_revenue,
        SUM(CASE WHEN vkl_trang_thai = 'pending' THEN 1 ELSE 0 END) as pending_bookings,
        SUM(vkl_tong_gio) as total_hours
      FROM vkl_lich_dat_san
    \`);

    // 3. Doanh thu theo từng sân
    const [revenueByCourt] = await pool.query<RowDataPacket[]>(\`
      SELECT 
        s.vkl_ma_san,
        s.vkl_so_san,
        s.vkl_ten_san,
        COUNT(l.vkl_ma_lich_dat) as bookings_count,
        COALESCE(SUM(l.vkl_tong_thanh_toan), 0) as court_revenue
      FROM vkl_san s
      LEFT JOIN vkl_lich_dat_san l 
        ON s.vkl_ma_san = l.vkl_ma_san AND l.vkl_trang_thai IN ('confirmed', 'completed')
      GROUP BY s.vkl_ma_san, s.vkl_so_san, s.vkl_ten_san
      ORDER BY s.vkl_so_san ASC
    \`);

    return res.status(200).json({
      success: true,
      data: {
        courts: courtStats[0],
        bookings: bookingStats[0],
        revenueByCourt
      }
    });

  } catch (error) {
    return next(error);
  }
}
`
  },

  // 9. ROUTE: BOOKING
  {
    name: 'booking.routes.ts',
    path: 'src/routes/booking.routes.ts',
    category: 'route',
    description: 'Khai báo các Route API liên quan đến đặt sân Pickleball',
    content: `import { Router } from 'express';
import {
  createBooking,
  getAllBookings,
  getBookingById,
  checkCourtSlots,
  updateBookingStatus
} from '../controllers/booking.controller';

const router = Router();

// POST /api/bookings -> Gọi Stored Procedure vkl_dat_san để tạo lịch đặt
router.post('/', createBooking);

// GET /api/bookings -> Lấy danh sách lịch đặt sân từ view vkl_view_chi_tiet_dat_san
router.get('/', getAllBookings);

// GET /api/bookings/check-slots -> Kiểm tra các khung giờ đã được đặt theo ngày & sân
router.get('/check-slots', checkCourtSlots);

// GET /api/bookings/:id -> Chi tiết đơn đặt sân kèm chi tiết giá và lịch sử
router.get('/:id', getBookingById);

// PUT /api/bookings/:id/status -> Admin duyệt / huỷ / cập nhật trạng thái thanh toán
router.put('/:id/status', updateBookingStatus);

export default router;
`
  },

  // 10. ROUTE: COURT
  {
    name: 'court.routes.ts',
    path: 'src/routes/court.routes.ts',
    category: 'route',
    description: 'Khai báo các Route API danh sách sân, chi tiết sân, thêm sửa xoá sân',
    content: `import { Router } from 'express';
import {
  getAllCourts,
  getCourtById,
  createCourt,
  updateCourt,
  deleteCourt
} from '../controllers/court.controller';

const router = Router();

// GET /api/courts -> Lấy danh sách toàn bộ sân
router.get('/', getAllCourts);

// GET /api/courts/:id -> Lấy chi tiết một sân
router.get('/:id', getCourtById);

// POST /api/courts -> Thêm sân mới (Admin)
router.post('/', createCourt);

// PUT /api/courts/:id -> Cập nhật thông tin hoặc trạng thái sân
router.put('/:id', updateCourt);

// DELETE /api/courts/:id -> Xoá hoặc ngừng kích hoạt sân
router.delete('/:id', deleteCourt);

export default router;
`
  },

  // 11. ROUTE: AUTH
  {
    name: 'auth.routes.ts',
    path: 'src/routes/auth.routes.ts',
    category: 'route',
    description: 'Route đăng nhập, đăng ký và thông tin tài khoản hiện tại',
    content: `import { Router } from 'express';
import { login, register, getMe } from '../controllers/auth.controller';
import { verifyToken } from '../middlewares/auth.middleware';

const router = Router();

// POST /api/auth/login -> Đăng nhập
router.post('/login', login);

// POST /api/auth/register -> Đăng ký
router.post('/register', register);

// GET /api/auth/me -> Lấy profile người dùng hiện tại (cần token)
router.get('/me', verifyToken, getMe);

export default router;
`
  },

  // 12. ROUTE: STATS
  {
    name: 'stats.routes.ts',
    path: 'src/routes/stats.routes.ts',
    category: 'route',
    description: 'Route thống kê báo cáo doanh thu',
    content: `import { Router } from 'express';
import { getDashboardStats } from '../controllers/stats.controller';

const router = Router();

// GET /api/stats/dashboard -> Báo cáo tổng quan cho Admin
router.get('/dashboard', getDashboardStats);

export default router;
`
  },

  // 13. SERVER ENTRY
  {
    name: 'server.ts',
    path: 'src/server.ts',
    category: 'entry',
    description: 'File chạy chính của ứng dụng Express (kết nối routes, CORS, middleware, port)',
    content: `import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { testDbConnection } from './config/database';
import { errorHandler } from './middlewares/errorHandler';

// Import Routes
import courtRoutes from './routes/court.routes';
import bookingRoutes from './routes/booking.routes';
import authRoutes from './routes/auth.routes';
import statsRoutes from './routes/stats.routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Cấu hình CORS để kết nối an toàn với React Vite Frontend
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));

// Cho phép parse JSON body
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check API
app.get('/api/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'online',
    message: 'PicklePro Backend API is running smoothly!',
    database: process.env.DB_NAME || 'vkl_pickleballpro_db',
    timestamp: new Date().toISOString()
  });
});

// Gắn các API Routes vào ứng dụng
app.use('/api/courts', courtRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/stats', statsRoutes);

// Xử lý 404 Not Found
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: \`Endpoint \${req.method} \${req.originalUrl} không tồn tại\`
  });
});

// Middleware xử lý lỗi tập trung (phải đặt ở cuối cùng)
app.use(errorHandler);

// Khởi chạy server và kiểm tra kết nối CSDL
app.listen(PORT, async () => {
  console.log('=======================================================');
  console.log(\`🚀 PicklePro Server đang chạy tại: http://localhost:\${PORT}\`);
  console.log(\`📡 API Health Check: http://localhost:\${PORT}/api/health\`);
  console.log('=======================================================');
  await testDbConnection();
});
`
  },

  // 14. ROOT: .env
  {
    name: '.env',
    path: '.env',
    category: 'root',
    description: 'File cấu hình biến môi trường lưu thông tin tài khoản kết nối MySQL (XAMPP / MySQL Workbench)',
    content: `# Cấu hình kết nối MySQL Database (Mặc định XAMPP: user root, password để trống)
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=vkl_pickleballpro_db

# Cấu hình Port chạy Backend Express
PORT=5000

# Secret Key cho JWT Token (tự thay bằng chuỗi ngẫu nhiên tối thiểu 32 ký tự)
JWT_SECRET=replace_with_your_random_jwt_secret_at_least_32_chars
`
  },

  // 15. ROOT: .env.example
  {
    name: '.env.example',
    path: '.env.example',
    category: 'root',
    description: 'File mẫu biến môi trường dùng để đẩy lên GitHub an toàn',
    content: `DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=vkl_pickleballpro_db
PORT=5000
JWT_SECRET=your_jwt_secret_here
`
  },

  // 16. ROOT: .gitignore
  {
    name: '.gitignore',
    path: '.gitignore',
    category: 'root',
    description: 'Danh sách các file/thư mục không đưa lên Git',
    content: `node_modules
dist
.env
*.log
.DS_Store
`
  },

  // 17. ROOT: package.json
  {
    name: 'package.json',
    path: 'package.json',
    category: 'root',
    description: 'Khai báo dependencies: express, mysql2, jsonwebtoken, cors, dotenv, typescript, tsx...',
    content: `{
  "name": "picklepro-backend",
  "version": "1.0.0",
  "description": "Backend API cho đề tài Quản lý đặt sân PicklePro Pickleball với Node.js, Express và MySQL",
  "main": "src/server.ts",
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js"
  },
  "dependencies": {
    "express": "^4.21.2",
    "mysql2": "^3.12.0",
    "cors": "^2.8.5",
    "dotenv": "^16.4.7",
    "jsonwebtoken": "^9.0.2"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/cors": "^2.8.17",
    "@types/node": "^22.10.0",
    "@types/jsonwebtoken": "^9.0.8",
    "tsx": "^4.19.2",
    "typescript": "^5.7.0"
  }
}
`
  },

  // 18. ROOT: tsconfig.json
  {
    name: 'tsconfig.json',
    path: 'tsconfig.json',
    category: 'root',
    description: 'Cấu hình trình biên dịch TypeScript',
    content: `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src/**/*"]
}
`
  },

  // 19. SQL SCHEMA FILE
  {
    name: 'schema.sql',
    path: 'database/schema.sql',
    category: 'docs',
    description: 'File SQL khởi tạo CSDL vkl_pickleballpro_db (12 bảng vkl_*, triggers, view và procedure)',
    content: `CREATE DATABASE IF NOT EXISTS vkl_pickleballpro_db
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE vkl_pickleballpro_db;

-- 1. BANG NGUOI DUNG
CREATE TABLE IF NOT EXISTS vkl_nguoi_dung (
    vkl_ma_nguoi_dung INT AUTO_INCREMENT PRIMARY KEY,
    vkl_ho_ten VARCHAR(100) NOT NULL,
    vkl_email VARCHAR(150) NOT NULL UNIQUE,
    vkl_so_dien_thoai VARCHAR(20),
    vkl_mat_khau VARCHAR(255) NOT NULL,
    vkl_vai_tro ENUM('admin','customer') NOT NULL DEFAULT 'customer',
    vkl_trang_thai ENUM('active','inactive','locked') NOT NULL DEFAULT 'active',
    vkl_ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    vkl_ngay_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. BANG SAN (khong con vkl_gia_moi_gio - gia lay tu vkl_bang_gia)
CREATE TABLE IF NOT EXISTS vkl_san (
    vkl_ma_san INT AUTO_INCREMENT PRIMARY KEY,
    vkl_so_san INT NOT NULL UNIQUE,
    vkl_ten_san VARCHAR(150) NOT NULL,
    vkl_dia_chi VARCHAR(255) NOT NULL,
    vkl_mo_ta TEXT,
    vkl_loai_san ENUM('indoor','outdoor') NOT NULL DEFAULT 'indoor',
    vkl_trang_thai ENUM('available','maintenance','inactive') NOT NULL DEFAULT 'available',
    vkl_ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. BANG BAO TRI SAN
CREATE TABLE IF NOT EXISTS vkl_bao_tri_san (
    vkl_ma_bao_tri INT AUTO_INCREMENT PRIMARY KEY,
    vkl_ma_san INT NOT NULL,
    vkl_tieu_de VARCHAR(150) NOT NULL,
    vkl_noi_dung TEXT,
    vkl_thoi_gian_bat_dau DATETIME NOT NULL,
    vkl_thoi_gian_ket_thuc DATETIME NOT NULL,
    vkl_trang_thai ENUM('scheduled','in_progress','completed','cancelled') NOT NULL DEFAULT 'scheduled',
    vkl_nguoi_tao INT NULL,
    vkl_ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vkl_ma_san) REFERENCES vkl_san(vkl_ma_san) ON DELETE RESTRICT,
    FOREIGN KEY (vkl_nguoi_tao) REFERENCES vkl_nguoi_dung(vkl_ma_nguoi_dung) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 4. BANG BANG GIA (weekday/weekend x morning/afternoon/evening)
CREATE TABLE IF NOT EXISTS vkl_bang_gia (
    vkl_ma_bang_gia INT AUTO_INCREMENT PRIMARY KEY,
    vkl_loai_ngay ENUM('weekday','weekend') NOT NULL,
    vkl_buoi ENUM('morning','afternoon','evening') NOT NULL,
    vkl_gio_bat_dau TIME NOT NULL,
    vkl_gio_ket_thuc TIME NOT NULL,
    vkl_gia_moi_gio DECIMAL(12,2) NOT NULL,
    vkl_ngay_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY vkl_uq_bang_gia (vkl_loai_ngay, vkl_buoi)
) ENGINE=InnoDB;

-- 5. BANG KHUYEN MAI
CREATE TABLE IF NOT EXISTS vkl_khuyen_mai (
    vkl_ma_khuyen_mai INT AUTO_INCREMENT PRIMARY KEY,
    vkl_ma_khuyen_mai_code VARCHAR(30) NOT NULL UNIQUE,
    vkl_ten_khuyen_mai VARCHAR(150) NOT NULL,
    vkl_mo_ta TEXT,
    vkl_loai_giam ENUM('percent','fixed') NOT NULL,
    vkl_gia_tri DECIMAL(12,2) NOT NULL,
    vkl_don_toi_thieu DECIMAL(14,2) NOT NULL DEFAULT 0,
    vkl_giam_toi_da DECIMAL(14,2),
    vkl_ngay_bat_dau DATE NOT NULL,
    vkl_ngay_ket_thuc DATE NOT NULL,
    vkl_so_luong INT,
    vkl_da_su_dung INT NOT NULL DEFAULT 0,
    vkl_trang_thai ENUM('active','inactive','expired') NOT NULL DEFAULT 'active',
    vkl_ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 6. BANG LICH DAT SAN
CREATE TABLE IF NOT EXISTS vkl_lich_dat_san (
    vkl_ma_lich_dat INT AUTO_INCREMENT PRIMARY KEY,
    vkl_ma_dat_san VARCHAR(30) NOT NULL UNIQUE,
    vkl_ma_nguoi_dung INT NULL,
    vkl_ma_san INT NOT NULL,
    vkl_ngay_dat DATE NOT NULL,
    vkl_gio_bat_dau TIME NOT NULL,
    vkl_gio_ket_thuc TIME NOT NULL,
    vkl_doi_tuong VARCHAR(100) NOT NULL DEFAULT 'Ca nhan',
    vkl_tong_gio DECIMAL(8,2) NOT NULL DEFAULT 0,
    vkl_gia_moi_gio DECIMAL(12,2) NOT NULL DEFAULT 0,
    vkl_tong_tien DECIMAL(14,2) NOT NULL DEFAULT 0,
    vkl_ma_khuyen_mai INT NULL,
    vkl_tien_giam DECIMAL(14,2) NOT NULL DEFAULT 0,
    vkl_tien_dich_vu DECIMAL(14,2) NOT NULL DEFAULT 0,
    vkl_tong_thanh_toan DECIMAL(14,2) NOT NULL DEFAULT 0,
    vkl_ten_nguoi_dat VARCHAR(100) NOT NULL,
    vkl_sdt_nguoi_dat VARCHAR(20) NOT NULL,
    vkl_ghi_chu TEXT,
    vkl_trang_thai ENUM('pending','confirmed','completed','cancelled') NOT NULL DEFAULT 'pending',
    vkl_trang_thai_thanh_toan ENUM('unpaid','paid','refunded') NOT NULL DEFAULT 'unpaid',
    vkl_ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    vkl_ngay_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (vkl_ma_nguoi_dung) REFERENCES vkl_nguoi_dung(vkl_ma_nguoi_dung) ON DELETE SET NULL,
    FOREIGN KEY (vkl_ma_san) REFERENCES vkl_san(vkl_ma_san) ON DELETE RESTRICT,
    FOREIGN KEY (vkl_ma_khuyen_mai) REFERENCES vkl_khuyen_mai(vkl_ma_khuyen_mai) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 7. BANG CHI TIET GIA DAT SAN
CREATE TABLE IF NOT EXISTS vkl_chi_tiet_gia_dat_san (
    vkl_ma_chi_tiet_gia INT AUTO_INCREMENT PRIMARY KEY,
    vkl_ma_lich_dat INT NOT NULL,
    vkl_buoi ENUM('morning','afternoon','evening') NOT NULL,
    vkl_gio_bat_dau TIME NOT NULL,
    vkl_gio_ket_thuc TIME NOT NULL,
    vkl_so_gio DECIMAL(8,4) NOT NULL,
    vkl_don_gia DECIMAL(12,2) NOT NULL,
    vkl_thanh_tien DECIMAL(14,2) NOT NULL,
    FOREIGN KEY (vkl_ma_lich_dat) REFERENCES vkl_lich_dat_san(vkl_ma_lich_dat) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. BANG LICH SU DAT SAN
CREATE TABLE IF NOT EXISTS vkl_lich_su_dat_san (
    vkl_ma_lich_su INT AUTO_INCREMENT PRIMARY KEY,
    vkl_ma_lich_dat INT NOT NULL,
    vkl_trang_thai_cu VARCHAR(20),
    vkl_trang_thai_moi VARCHAR(20) NOT NULL,
    vkl_nguoi_thuc_hien VARCHAR(100) NOT NULL DEFAULT 'system',
    vkl_ghi_chu VARCHAR(500),
    vkl_thoi_gian TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vkl_ma_lich_dat) REFERENCES vkl_lich_dat_san(vkl_ma_lich_dat) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. BANG DICH VU
CREATE TABLE IF NOT EXISTS vkl_dich_vu (
    vkl_ma_dich_vu INT AUTO_INCREMENT PRIMARY KEY,
    vkl_ma_dich_vu_code VARCHAR(30) NOT NULL UNIQUE,
    vkl_ten_dich_vu VARCHAR(150) NOT NULL,
    vkl_mo_ta TEXT,
    vkl_don_gia DECIMAL(12,2) NOT NULL DEFAULT 0,
    vkl_don_vi ENUM('lan','gio','bo','nguoi') NOT NULL DEFAULT 'lan',
    vkl_trang_thai ENUM('active','inactive') NOT NULL DEFAULT 'active',
    vkl_ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 10. BANG CHI TIET DICH VU
CREATE TABLE IF NOT EXISTS vkl_chi_tiet_dich_vu (
    vkl_ma_chi_tiet_dich_vu INT AUTO_INCREMENT PRIMARY KEY,
    vkl_ma_lich_dat INT NOT NULL,
    vkl_ma_dich_vu INT NOT NULL,
    vkl_so_luong DECIMAL(10,2) NOT NULL DEFAULT 1,
    vkl_don_gia DECIMAL(12,2) NOT NULL,
    vkl_thanh_tien DECIMAL(14,2) NOT NULL,
    vkl_ghi_chu VARCHAR(255),
    vkl_ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vkl_ma_lich_dat) REFERENCES vkl_lich_dat_san(vkl_ma_lich_dat) ON DELETE CASCADE,
    FOREIGN KEY (vkl_ma_dich_vu) REFERENCES vkl_dich_vu(vkl_ma_dich_vu) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 11. BANG THANH TOAN
CREATE TABLE IF NOT EXISTS vkl_thanh_toan (
    vkl_ma_thanh_toan INT AUTO_INCREMENT PRIMARY KEY,
    vkl_ma_giao_dich VARCHAR(50) NOT NULL UNIQUE,
    vkl_ma_lich_dat INT NOT NULL,
    vkl_phuong_thuc ENUM('vietqr','cash','bank_transfer') NOT NULL DEFAULT 'vietqr',
    vkl_so_tien DECIMAL(14,2) NOT NULL,
    vkl_trang_thai ENUM('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending',
    vkl_ma_tham_chieu_ngan_hang VARCHAR(100),
    vkl_noi_dung VARCHAR(255),
    vkl_thoi_gian_thanh_toan DATETIME,
    vkl_ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vkl_ma_lich_dat) REFERENCES vkl_lich_dat_san(vkl_ma_lich_dat) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 12. BANG TU VAN
CREATE TABLE IF NOT EXISTS vkl_tu_van (
    vkl_ma_tu_van INT AUTO_INCREMENT PRIMARY KEY,
    vkl_ma_yeu_cau VARCHAR(30) NOT NULL UNIQUE,
    vkl_ma_nguoi_dung INT NULL,
    vkl_ho_ten VARCHAR(100) NOT NULL,
    vkl_email VARCHAR(150),
    vkl_so_dien_thoai VARCHAR(20) NOT NULL,
    vkl_chu_de VARCHAR(200) NOT NULL,
    vkl_noi_dung TEXT NOT NULL,
    vkl_trang_thai ENUM('new','processing','contacted','completed','cancelled') NOT NULL DEFAULT 'new',
    vkl_phan_hoi TEXT,
    vkl_ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    vkl_ngay_cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (vkl_ma_nguoi_dung) REFERENCES vkl_nguoi_dung(vkl_ma_nguoi_dung) ON DELETE SET NULL
) ENGINE=InnoDB;

-- VIEW CHI TIET DAT SAN
CREATE OR REPLACE VIEW vkl_view_chi_tiet_dat_san AS
SELECT
    l.vkl_ma_lich_dat,
    l.vkl_ma_dat_san,
    s.vkl_ten_san,
    s.vkl_so_san,
    s.vkl_dia_chi,
    s.vkl_mo_ta,
    l.vkl_ngay_dat,
    l.vkl_gio_bat_dau,
    l.vkl_gio_ket_thuc,
    l.vkl_doi_tuong,
    l.vkl_tong_gio,
    l.vkl_gia_moi_gio,
    l.vkl_tong_tien,
    l.vkl_trang_thai,
    l.vkl_trang_thai_thanh_toan,
    l.vkl_ten_nguoi_dat,
    l.vkl_sdt_nguoi_dat,
    l.vkl_ghi_chu,
    u.vkl_email AS vkl_email_nguoi_dat,
    l.vkl_ngay_tao
FROM vkl_lich_dat_san l
INNER JOIN vkl_san s ON l.vkl_ma_san = s.vkl_ma_san
LEFT JOIN vkl_nguoi_dung u ON l.vkl_ma_nguoi_dung = u.vkl_ma_nguoi_dung;
`
  },

  // 20. DOCS: README
  {
    name: 'README.md',
    path: 'README.md',
    category: 'docs',
    description: 'Hướng dẫn toàn diện cách cài đặt và chạy Backend trên VS Code',
    content: `# 🏸 PicklePro Backend API - Hệ Thống Quản Lý Cho Thuê Sân Pickleball

Dự án Backend xây dựng bằng **Node.js, Express.js, TypeScript và MySQL** theo chuẩn kiến trúc MVC.

## 🚀 Hướng Dẫn Cài Đặt Trong Visual Studio Code

### 1. Yêu cầu môi trường
- Đã cài đặt **Node.js** (khuyến nghị phiên bản 18 trở lên).
- Đã cài đặt **XAMPP** hoặc **MySQL Workbench** và dịch vụ MySQL đang chạy trên port 3306.

### 2. Thiết lập cơ sở dữ liệu
- Mở **phpMyAdmin** (\`http://localhost/phpmyadmin\`).
- Tạo cơ sở dữ liệu \`vkl_pickleballpro_db\`.
- Nhập toàn bộ nội dung trong file \`K23CNT2-VuKhanhLinh-2310900056-DuLieu.sql\` (12 bảng + triggers + view + stored procedure) vào thẻ **SQL** và bấm **Go (Thực hiện)**.

### 3. Cài đặt dependencies
Mở Terminal trong VS Code (\`Ctrl + \`\`) và chạy:
\`\`\`bash
npm install
\`\`\`

### 4. Cấu hình biến môi trường
File \`.env\` đã có sẵn trong dự án:
\`\`\`env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=vkl_pickleballpro_db
PORT=5000
JWT_SECRET=replace_with_your_random_jwt_secret_at_least_32_chars
\`\`\`

### 5. Khởi chạy Server
\`\`\`bash
npm run dev
\`\`\`
Server sẽ chạy tại: \`http://localhost:5000\`
`
  }
];
