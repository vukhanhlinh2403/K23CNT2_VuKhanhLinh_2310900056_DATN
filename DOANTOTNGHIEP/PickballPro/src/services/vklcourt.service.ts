import { VklCourtModel } from "../models/vklcourt.model";

export const CourtService = {
  findAll: (...args: Parameters<typeof VklCourtModel.findAll>) =>
    VklCourtModel.findAll(...args),

  findById: (...args: Parameters<typeof VklCourtModel.findById>) =>
    VklCourtModel.findById(...args),

  create: (...args: Parameters<typeof VklCourtModel.create>) =>
    VklCourtModel.create(...args),

  updateStatus: (...args: Parameters<typeof VklCourtModel.updateStatus>) =>
    VklCourtModel.updateStatus(...args),

  delete: (...args: Parameters<typeof VklCourtModel.delete>) =>
    VklCourtModel.delete(...args),

  findPricing: (...args: Parameters<typeof VklCourtModel.findPricing>) =>
    VklCourtModel.findPricing(...args),

  findMaintenance: (...args: Parameters<typeof VklCourtModel.findMaintenance>) =>
    VklCourtModel.findMaintenance(...args),
};