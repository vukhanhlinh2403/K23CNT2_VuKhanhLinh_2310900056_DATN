import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  VklSan,
  VklLichDatSan,
  VklBangGia,
  VklBaoTriSan,
  PaymentMethod,
  BookingStatus,
  PaymentStatus
} from '../types/vkltypes';
import { vklApi } from '../services/vklapi';

interface VklBookingContextType {
  courts: VklSan[];
  bookings: VklLichDatSan[];
  pricing: VklBangGia[];
  maintenance: VklBaoTriSan[];
  refreshData: () => void;
  createBooking: (data: Parameters<typeof vklApi.createBooking>[0]) => Promise<{ success: boolean; message: string; booking?: VklLichDatSan }>;
  createMultipleBookings: (data: Parameters<typeof vklApi.createMultipleBookings>[0]) => Promise<{ success: boolean; message: string; bookings?: VklLichDatSan[] }>;
  cancelBooking: (id: number) => Promise<{ success: boolean; message: string }>;
  rescheduleBooking: (data: Parameters<typeof vklApi.rescheduleBooking>[0]) => Promise<{
    success: boolean;
    message: string;
    booking?: VklLichDatSan;
    priceDiff?: number;
  }>;
  updateBookingStatus: (id: number, status: BookingStatus, actor?: string, note?: string) => Promise<{ success: boolean; message: string }>;
  updatePaymentStatus: (id: number, payStatus: PaymentStatus, method?: PaymentMethod) => Promise<{ success: boolean; message: string }>;
  saveCourt: (court: Partial<VklSan>) => Promise<{ success: boolean; message: string }>;
  deleteCourt: (id: number) => Promise<{ success: boolean; message: string }>;
  updatePricing: (id: number, newPrice: number) => Promise<{ success: boolean; message: string }>;
  createMaintenance: (data: Parameters<typeof vklApi.createMaintenance>[0]) => Promise<{ success: boolean; message: string }>;
  updateMaintenance: (id: number, update: Partial<VklBaoTriSan>) => Promise<{ success: boolean; message: string }>;
}

const VklBookingContext = createContext<VklBookingContextType | undefined>(undefined);

export const VklBookingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [courts, setCourts] = useState<VklSan[]>(() => vklApi.getCourts());
  const [bookings, setBookings] = useState<VklLichDatSan[]>(() => vklApi.getBookings());
  const [pricing, setPricing] = useState<VklBangGia[]>(() => vklApi.getPricing());
  const [maintenance, setMaintenance] = useState<VklBaoTriSan[]>(() => vklApi.getMaintenance());

  // Làm mới toàn bộ dữ liệu sân, lịch đặt, bảng giá và lịch bảo trì
  const refreshData = useCallback(() => {
    setCourts([...vklApi.getCourts()]);
    setBookings([...vklApi.getBookings()]);
    setPricing([...vklApi.getPricing()]);
    setMaintenance([...vklApi.getMaintenance()]);
  }, []);

  useEffect(() => {
    let mounted = true;
    let lastSyncAt = 0;

    const runSync = () => {
      const now = Date.now();
      if (now - lastSyncAt < 3000) return;
      lastSyncAt = now;
      vklApi.syncWithBackend().then((synced) => {
        if (synced && mounted) {
          refreshData();
        }
      });
    };

    const handleSynced = () => {
      if (mounted) {
        refreshData();
      }
    };

    // Đồng bộ ngay khi khởi chạy ứng dụng, khi đăng nhập xong và khi quay lại tab trình duyệt
    runSync();
    window.addEventListener('picklepro_backend_synced', handleSynced);
    window.addEventListener('focus', runSync);

    return () => {
      mounted = false;
      window.removeEventListener('picklepro_backend_synced', handleSynced);
      window.removeEventListener('focus', runSync);
    };
  }, [refreshData]);

  const createBooking = async (data: Parameters<typeof vklApi.createBooking>[0]) => {
    try {
      const res = vklApi.createBooking(data);
      refreshData();
      return {
        success: true,
        message: 'Đặt sân thành công! Bạn có thể xem lại mã vé trong Lịch sử đặt sân.',
        booking: res.booking
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Không thể tạo đơn đặt sân'
      };
    }
  };

  const createMultipleBookings = async (data: Parameters<typeof vklApi.createMultipleBookings>[0]) => {
    try {
      const res = vklApi.createMultipleBookings(data);
      refreshData();
      return {
        success: true,
        message: `Đặt thành công ${res.bookings.length} sân! Bạn có thể xem lại mã vé trong Lịch sử đặt sân.`,
        bookings: res.bookings
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Không thể tạo đơn đặt nhiều sân'
      };
    }
  };

  const cancelBooking = async (id: number) => {
    const success = vklApi.cancelBooking(id);
    if (success) {
      refreshData();
      return { success: true, message: 'Đã hủy lịch đặt sân thành công' };
    }
    return { success: false, message: 'Không thể hủy lịch đặt sân' };
  };

  // Gọi API đổi sân / đổi khung giờ và làm mới danh sách lịch đặt ngay lập tức
  const rescheduleBooking = async (data: Parameters<typeof vklApi.rescheduleBooking>[0]) => {
    try {
      const res = vklApi.rescheduleBooking(data);
      refreshData();
      return {
        success: true,
        message: 'Đổi lịch đặt sân thành công!',
        booking: res.booking,
        priceDiff: res.priceDiff
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Không thể đổi lịch đặt sân'
      };
    }
  };

  const updateBookingStatus = async (id: number, status: BookingStatus, actor = 'admin', note?: string) => {
    const success = vklApi.updateBookingStatus(id, status, actor, note);
    if (success) {
      refreshData();
      return { success: true, message: 'Cập nhật trạng thái lịch đặt thành công' };
    }
    return { success: false, message: 'Không thể cập nhật trạng thái' };
  };

  const updatePaymentStatus = async (id: number, payStatus: PaymentStatus, method?: PaymentMethod) => {
    const success = vklApi.updatePaymentStatus(id, payStatus, method);
    if (success) {
      refreshData();
      return { success: true, message: 'Cập nhật trạng thái thanh toán thành công' };
    }
    return { success: false, message: 'Không thể cập nhật thanh toán' };
  };

  const saveCourt = async (court: Partial<VklSan>) => {
    vklApi.saveCourt(court);
    refreshData();
    return { success: true, message: 'Đã lưu thông tin sân thành công' };
  };

  const deleteCourt = async (id: number) => {
    const success = vklApi.deleteCourt(id);
    if (success) {
      refreshData();
      return { success: true, message: 'Đã chuyển sân sang trạng thái ngưng hoạt động' };
    }
    return { success: false, message: 'Lỗi khi xóa sân' };
  };

  const updatePricing = async (id: number, newPrice: number) => {
    const updated = vklApi.updatePricing(id, newPrice);
    if (updated) {
      refreshData();
      return { success: true, message: 'Đã cập nhật bảng giá thành công' };
    }
    return { success: false, message: 'Không tìm thấy dòng bảng giá cần sửa' };
  };

  const createMaintenance = async (data: Parameters<typeof vklApi.createMaintenance>[0]) => {
    try {
      vklApi.createMaintenance(data);
      refreshData();
      return { success: true, message: 'Đã thêm lịch bảo trì sân thành công' };
    } catch (error: any) {
      return { success: false, message: error.message || 'Lỗi tạo lịch bảo trì' };
    }
  };

  const updateMaintenance = async (id: number, update: Partial<VklBaoTriSan>) => {
    const updated = vklApi.updateMaintenance(id, update);
    if (updated) {
      refreshData();
      return { success: true, message: 'Đã cập nhật lịch bảo trì thành công' };
    }
    return { success: false, message: 'Không tìm thấy lịch bảo trì' };
  };

  return (
    <VklBookingContext.Provider
      value={{
        courts,
        bookings,
        pricing,
        maintenance,
        refreshData,
        createBooking,
        createMultipleBookings,
        cancelBooking,
        rescheduleBooking,
        updateBookingStatus,
        updatePaymentStatus,
        saveCourt,
        deleteCourt,
        updatePricing,
        createMaintenance,
        updateMaintenance
      }}
    >
      {children}
    </VklBookingContext.Provider>
  );
};

export const useVklBooking = () => {
  const context = useContext(VklBookingContext);
  if (!context) throw new Error('useVklBooking must be used within VklBookingProvider');
  return context;
};
