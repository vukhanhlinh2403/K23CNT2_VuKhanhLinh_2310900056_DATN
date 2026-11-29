import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();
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

// Hàm kiểm tra kết nối CSDL khi khởi động
export async function testDbConnection(): Promise<void> {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Đã kết nối thành công tới MySQL Database:', process.env.DB_NAME || 'vkl_pickleballpro_db');
    connection.release();
  } catch (error: any) {
    console.error('❌ Lỗi kết nối MySQL Database:', error.message);
    console.error('👉 Vui lòng mở XAMPP Control Panel và bấm [Start] ở mục MySQL!');
  }
}

export default pool;