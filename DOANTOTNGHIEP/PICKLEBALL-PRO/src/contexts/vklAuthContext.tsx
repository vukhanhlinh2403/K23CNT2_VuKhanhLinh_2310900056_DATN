import React, { createContext, useContext, useState, useEffect } from 'react';
import { VklNguoiDung, VipTierId, PaymentMethod } from '../types/vkltypes';
import { vklApi, vklGetAuthToken, vklSetAuthToken } from '../services/vklapi';
import { vklSetStorage } from '../utils/vklhelpers';

interface VklAuthContextType {
  currentUser: VklNguoiDung | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, pass: string) => Promise<{ success: boolean; message: string; user?: VklNguoiDung }>;
  register: (name: string, email: string, phone: string, pass: string) => Promise<{ success: boolean; message: string; user?: VklNguoiDung }>;
  logout: () => void;
  forgotPassword: (phone: string, newPass: string) => Promise<{ success: boolean; message: string }>;
  registerVip: (packageId: VipTierId, paymentMethod: PaymentMethod) => Promise<{ success: boolean; message: string }>;
  switchDemoAccount: (role: 'admin' | 'customer') => void;
  refreshUser: () => void;
}

const VklAuthContext = createContext<VklAuthContextType | undefined>(undefined);

export const VklAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<VklNguoiDung | null>(() => {
    try {
      localStorage.removeItem('picklepro_current_user');
      const sessionUser = sessionStorage.getItem('picklepro_session_user');
      if (sessionUser) {
        return JSON.parse(sessionUser);
      }
    } catch {
      // ignore
    }
    return null;
  });

  useEffect(() => {
    if (currentUser) {
      try {
        sessionStorage.setItem('picklepro_session_user', JSON.stringify(currentUser));
        vklSetStorage('current_user', currentUser);
      } catch {
        // ignore
      }
    } else {
      try {
        sessionStorage.removeItem('picklepro_session_user');
        localStorage.removeItem('picklepro_current_user');
      } catch {
        // ignore
      }
    }
  }, [currentUser]);

  // Kiểm tra phiên JWT với backend MySQL khi tải lại trang để tránh lỗi 401 âm thầm khi server khởi động lại
  useEffect(() => {
    if (!currentUser || !vklGetAuthToken()) return;
    let cancelled = false;
    void vklApi.verifyBackendSession().then((res) => {
      if (cancelled) return;
      if (res.valid && res.user) {
        setCurrentUser((prev) =>
          prev
            ? {
                ...prev,
                ...res.user,
                vkl_ma_nguoi_dung: Number(res.user.vkl_ma_nguoi_dung)
              }
            : prev
        );
        void vklApi.syncWithBackend();
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshUser = () => {
    if (currentUser) {
      const refreshed = vklApi.getUserById(currentUser.vkl_ma_nguoi_dung);
      if (refreshed) setCurrentUser({ ...refreshed });
    }
  };

  const login = async (emailOrPhone: string, pass: string) => {
    const term = emailOrPhone.trim().toLowerCase();
    const cleanPhone = emailOrPhone.replace(/[^0-9]/g, '');

    const users = vklApi.getUsers();
    const localMatch = users.find(u =>
      u.vkl_email.toLowerCase() === term ||
      (cleanPhone && u.vkl_so_dien_thoai.replace(/[^0-9]/g, '') === cleanPhone)
    );

    // Thử đăng nhập qua Express backend nếu server đang chạy
    const emailForBackend = localMatch?.vkl_email || (term.includes('@') ? term : '');
    if (emailForBackend) {
      const apiRes = await vklApi.backendLogin(emailForBackend, pass);
      if (apiRes) {
        if (apiRes.success && apiRes.data?.user) {
          const backendUser: VklNguoiDung = {
            ...localMatch,
            ...apiRes.data.user,
            vkl_ma_nguoi_dung: Number(apiRes.data.user.vkl_ma_nguoi_dung)
          };
          vklApi.saveUser(backendUser);
          setCurrentUser(backendUser);
          return { success: true, message: 'Đăng nhập thành công!', user: backendUser };
        }
        if (apiRes.message) {
          // Cho phép đăng nhập tài khoản mẫu SQL chưa có bcrypt hash bằng mật khẩu demo cục bộ
          const isPlaceholderSeed = apiRes.message.includes('chưa được thiết lập mật khẩu');
          if (!isPlaceholderSeed) {
            return { success: false, message: apiRes.message };
          }
        }
      }
    }

    // Fallback kiểm tra dữ liệu local (khi chạy thuần frontend hoặc chưa mở backend)
    if (!localMatch) {
      return { success: false, message: 'Tài khoản không tồn tại trong hệ thống!' };
    }

    if (localMatch.vkl_trang_thai === 'locked') {
      return { success: false, message: 'Tài khoản đã bị khóa! Vui lòng liên hệ quản trị viên.' };
    }
    if (localMatch.vkl_trang_thai === 'inactive') {
      return { success: false, message: 'Tài khoản đang tạm ngừng hoạt động! Vui lòng liên hệ quản trị viên.' };
    }

    // Cho phép đăng nhập tài khoản admin bằng mật khẩu CSDL mới (admin123456) hoặc mật khẩu demo (Admin@123)
    if (
      localMatch.vkl_mat_khau !== pass &&
      !(localMatch.vkl_vai_tro === 'admin' && (pass === 'admin123456' || pass === 'Admin@123')) &&
      !(localMatch.vkl_vai_tro === 'customer' && pass === 'KhachHang@123')
    ) {
      return { success: false, message: 'Mật khẩu không chính xác!' };
    }

    // Nếu đăng nhập chế độ cục bộ/tài khoản mẫu chưa có hash trong SQL, xóa token cũ tránh gửi nhầm
    vklSetAuthToken(null);
    setCurrentUser(localMatch);
    return { success: true, message: 'Đăng nhập thành công!', user: localMatch };
  };

  const register = async (name: string, email: string, phone: string, pass: string) => {
    const existing = vklApi.getUserByEmail(email);
    if (existing) {
      return { success: false, message: 'Email này đã được đăng ký!' };
    }

    const apiRes = await vklApi.backendRegister({ name, email, phone, password: pass });
    if (apiRes && !apiRes.success) {
      return { success: false, message: apiRes.message || 'Không thể đăng ký tài khoản!' };
    }

    if (apiRes?.success) {
      if (apiRes.data?.user) {
        if (apiRes.data.token) {
          vklSetAuthToken(apiRes.data.token);
        }
        const createdUser: VklNguoiDung = {
          ...apiRes.data.user,
          vkl_ma_nguoi_dung: Number(apiRes.data.user.vkl_ma_nguoi_dung),
          vkl_mat_khau: pass
        };
        vklApi.saveUser(createdUser);
        setCurrentUser(createdUser);
        return { success: true, message: 'Đăng ký tài khoản thành công!', user: createdUser };
      }

      // Express /auth/register trả về data.id (chưa kèm JWT token), gọi tiếp login để lấy token thật
      const loginRes = await vklApi.backendLogin(email, pass);
      if (loginRes?.success && loginRes.data?.user) {
        const syncedUser: VklNguoiDung = {
          ...loginRes.data.user,
          vkl_ma_nguoi_dung: Number(loginRes.data.user.vkl_ma_nguoi_dung),
          vkl_mat_khau: pass
        };
        vklApi.saveUser(syncedUser);
        setCurrentUser(syncedUser);
        return { success: true, message: 'Đăng ký tài khoản thành công!', user: syncedUser };
      }

      if (apiRes.data?.id) {
        const createdUser = vklApi.saveUser({
          vkl_ma_nguoi_dung: Number(apiRes.data.id),
          vkl_ho_ten: apiRes.data.name || name,
          vkl_email: apiRes.data.email || email,
          vkl_so_dien_thoai: apiRes.data.phone || phone,
          vkl_mat_khau: pass,
          vkl_vai_tro: 'customer',
          vkl_trang_thai: 'active'
        });
        setCurrentUser(createdUser);
        return { success: true, message: 'Đăng ký tài khoản thành công!', user: createdUser };
      }
    }

    const newUser = vklApi.saveUser({
      vkl_ho_ten: name,
      vkl_email: email,
      vkl_so_dien_thoai: phone,
      vkl_mat_khau: pass,
      vkl_vai_tro: 'customer',
      vkl_trang_thai: 'active'
    });

    setCurrentUser(newUser);
    return { success: true, message: 'Đăng ký tài khoản thành công!', user: newUser };
  };

  const forgotPassword = async (phone: string, newPass: string) => {
    try {
      vklApi.resetPasswordByPhone(phone, newPass);
      return {
        success: true,
        message: 'Đổi mật khẩu thành công! Bạn có thể sử dụng mật khẩu mới này để đăng nhập ngay.'
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Không thể thiết lập lại mật khẩu'
      };
    }
  };

  const registerVip = async (packageId: VipTierId, paymentMethod: PaymentMethod) => {
    if (!currentUser) {
      return { success: false, message: 'Vui lòng đăng nhập trước khi đăng ký thẻ VIP!' };
    }
    try {
      const { user } = vklApi.registerVipTier(currentUser.vkl_ma_nguoi_dung, packageId, paymentMethod);
      setCurrentUser({ ...user });
      return { success: true, message: 'Đăng ký nâng cấp thẻ VIP thành công!' };
    } catch (error: any) {
      return { success: false, message: error.message || 'Lỗi khi nâng cấp VIP' };
    }
  };

  const logout = () => {
    vklSetAuthToken(null);
    setCurrentUser(null);
    try {
      sessionStorage.removeItem('picklepro_session_user');
      localStorage.removeItem('picklepro_current_user');
    } catch {
      // ignore
    }
  };

  const switchDemoAccount = (role: 'admin' | 'customer') => {
    // Xóa token JWT của tài khoản thật trước đó để tránh gửi nhầm quyền khi xem chế độ demo
    vklSetAuthToken(null);
    if (role === 'admin') {
      const admin = vklApi.getUserById(1);
      if (admin) setCurrentUser(admin);
    } else {
      const customer = vklApi.getUserById(2);
      if (customer) setCurrentUser(customer);
    }
  };

  return (
    <VklAuthContext.Provider
      value={{
        currentUser,
        isAuthenticated: !!currentUser,
        isAdmin: currentUser?.vkl_vai_tro === 'admin',
        login,
        register,
        logout,
        forgotPassword,
        registerVip,
        switchDemoAccount,
        refreshUser
      }}
    >
      {children}
    </VklAuthContext.Provider>
  );
};

export const useVklAuth = () => {
  const context = useContext(VklAuthContext);
  if (!context) throw new Error('useVklAuth must be used within VklAuthProvider');
  return context;
};
