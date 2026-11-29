import { VklBookingModel } from "../models/vklbooking.model";

export const BookingService = {
  findAll: (...args: Parameters<typeof VklBookingModel.findAll>) =>
    VklBookingModel.findAll(...args),

  findById: (...args: Parameters<typeof VklBookingModel.findById>) =>
    VklBookingModel.findById(...args),

  findDetails: (...args: Parameters<typeof VklBookingModel.findDetails>) =>
    VklBookingModel.findDetails(...args),

  findPriceBreakdown: (...args: Parameters<typeof VklBookingModel.findPriceBreakdown>) =>
    VklBookingModel.findPriceBreakdown(...args),

  findHistory: (...args: Parameters<typeof VklBookingModel.findHistory>) =>
    VklBookingModel.findHistory(...args),

  findServices: (...args: Parameters<typeof VklBookingModel.findServices>) =>
    VklBookingModel.findServices(...args),

  create: (...args: Parameters<typeof VklBookingModel.create>) =>
    VklBookingModel.create(...args),

  updateStatus: (...args: Parameters<typeof VklBookingModel.updateStatus>) =>
    VklBookingModel.updateStatus(...args),
};