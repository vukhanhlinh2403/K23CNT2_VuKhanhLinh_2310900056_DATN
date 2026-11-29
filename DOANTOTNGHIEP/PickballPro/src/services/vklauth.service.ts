import { VklUserModel } from "../models/vkluser.model";
import { signToken } from "../utils/vkljwt";
import { hashPassword, verifyPassword } from "../utils/vklsecurity";

export const VklAuthService = {
  async register(input: { vkl_ho_ten: string; vkl_email: string; vkl_so_dien_thoai?: string; password: string }) {
    const existed = await VklUserModel.findByEmail(input.vkl_email);
    if (existed) throw new Error("Email đã được sử dụng");
    const hash = hashPassword(input.password);
    const id = await VklUserModel.create({
      vkl_ho_ten: input.vkl_ho_ten,
      vkl_email: input.vkl_email,
      vkl_so_dien_thoai: input.vkl_so_dien_thoai,
      vkl_mat_khau: hash,
    });
    return { id };
  },
  async login(email: string, password: string) {
    const user = await VklUserModel.findByEmail(email);
    if (!user || user.vkl_trang_thai !== "active") throw new Error("Thông tin đăng nhập không hợp lệ");
    const valid = verifyPassword(password, user.vkl_mat_khau ?? "");
    if (!valid) throw new Error("Thông tin đăng nhập không hợp lệ");
    const token = signToken({ id: user.vkl_ma_nguoi_dung, role: user.vkl_vai_tro });
    const { vkl_mat_khau: _password, ...safeUser } = user;
    return { token, user: safeUser };
  },
};
