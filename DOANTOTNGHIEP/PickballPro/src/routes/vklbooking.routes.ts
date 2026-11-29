import { Router } from 'express';
import {
  createBooking,
  getAllBookings,
  checkCourtSlots,
  updateBookingStatus,
  getBookingById,
  cancelMyBooking,
  addBookingService,
  removeBookingService
} from '../controllers/vklbooking.controller';
import { authenticate, authorize } from '../middlewares/vklauth.middleware';

const router = Router();

router.get('/check-slots', checkCourtSlots);
router.post('/', authenticate, createBooking);
router.get('/', authenticate, getAllBookings);
router.get('/:id', authenticate, getBookingById);
router.post('/:id/services', authenticate, addBookingService);
router.delete('/:id/services/:detailId', authenticate, removeBookingService);
router.patch('/:id/cancel', authenticate, cancelMyBooking);
router.put('/:id/status', authenticate, authorize('admin'), updateBookingStatus);

export default router;
