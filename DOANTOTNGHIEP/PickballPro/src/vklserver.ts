import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { testDbConnection } from './config/vkldatabase';
import vklEnvironment from './config/vklEnvironment';
import { vklErrorMiddleware } from './middlewares/vklerror.middleware';
import { swaggerDocument, swaggerHtml } from './docs/vklswagger';

import courtRoutes from './routes/vklcourt.routes';
import bookingRoutes from './routes/vklbooking.routes';
import authRoutes from './routes/vklauth.routes';
import serviceRoutes, { consultationRouter } from './routes/vklservice.routes';
import promotionRoutes from './routes/vklpromotion.routes';
import paymentRoutes from './routes/vklpayment.routes';
import invoiceRoutes from './routes/vklinvoices.routes';
import userRoutes from './routes/vkluser.routes';
import dashboardRoutes from './routes/vkldashboard.routes';

dotenv.config();

const app = express();
const PORT = vklEnvironment.port;
const allowedOrigins = vklEnvironment.corsOrigin
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

app.use(cors({
  origin: allowedOrigins.length ? allowedOrigins : ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'online',
    project: 'PicklePro - SV: Vũ Khánh Linh (K23CNT2)',
    database: process.env.DB_NAME || 'vkl_pickleballpro_db',
    tables: 12,
    timestamp: new Date().toISOString()
  });
});

// Swagger API Documentation
app.get('/api-docs.json', (_req: Request, res: Response) => {
  res.json(swaggerDocument);
});
app.get('/api-docs', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(swaggerHtml);
});

// Gắn toàn bộ routes cho hệ thống 12 bảng vkl_pickleballpro_db
app.use('/api/auth', authRoutes);
app.use('/api/courts', courtRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/consultations', consultationRouter);
app.use('/api/promotions', promotionRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/users', userRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Xử lý 404 Not Found
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} không tồn tại`
  });
});

// Middleware xử lý lỗi tập trung
app.use(vklErrorMiddleware);

// Khởi chạy server và kiểm tra kết nối CSDL MySQL
app.listen(PORT, async () => {
  console.log('=======================================================');
  console.log(`🚀 PicklePro Server đang chạy tại: http://localhost:${PORT}`);
  console.log(`📡 Kiểm tra API Health: http://localhost:${PORT}/api/health`);
  console.log(`📘 Swagger API Docs: http://localhost:${PORT}/api-docs`);
  console.log('=======================================================');
  await testDbConnection();
});