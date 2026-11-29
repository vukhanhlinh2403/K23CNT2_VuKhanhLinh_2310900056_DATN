import { Router } from 'express';
import {
  getAllCourts,
  getCourtById,
  createCourt,
  updateCourt,
  deleteCourt,
  getPricing,
  updatePricing,
  listMaintenance,
  createMaintenance,
  updateMaintenance
} from '../controllers/vklcourt.controller';
import { authenticate, authorize } from '../middlewares/vklauth.middleware';

const router = Router();

router.get('/pricing', getPricing);
router.put('/pricing/:id', authenticate, authorize('admin'), updatePricing);
router.get('/maintenance', listMaintenance);
router.post('/maintenance', authenticate, authorize('admin'), createMaintenance);
router.patch('/maintenance/:id', authenticate, authorize('admin'), updateMaintenance);

router.get('/', getAllCourts);
router.get('/:id', getCourtById);
router.post('/', authenticate, authorize('admin'), createCourt);
router.put('/:id', authenticate, authorize('admin'), updateCourt);
router.delete('/:id', authenticate, authorize('admin'), deleteCourt);

export default router;
