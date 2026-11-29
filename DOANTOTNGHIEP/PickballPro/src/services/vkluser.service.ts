import { VklUserModel } from "../models/vkluser.model";

export const UserService = {
  findAll: (...args: Parameters<typeof VklUserModel.findAll>) =>
    VklUserModel.findAll(...args),

  findById: (...args: Parameters<typeof VklUserModel.findById>) =>
    VklUserModel.findById(...args),

  findByEmail: (...args: Parameters<typeof VklUserModel.findByEmail>) =>
    VklUserModel.findByEmail(...args),

  create: (...args: Parameters<typeof VklUserModel.create>) =>
    VklUserModel.create(...args),

  update: (...args: Parameters<typeof VklUserModel.update>) =>
    VklUserModel.update(...args),

  delete: (...args: Parameters<typeof VklUserModel.delete>) =>
    VklUserModel.delete(...args),
};