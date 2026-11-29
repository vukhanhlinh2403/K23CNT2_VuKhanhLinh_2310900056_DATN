import { Router } from 'express';
import {
  listPromotions,
  checkPromotion,
  createPromotion,
  updatePromotion,
  deletePromotion
} from '../controllers/vklpromotion.controller';
import { authenticate, authorize } from '../middlewares/vklauth.middleware';

const router = Router();
router.get('/', listPromotions);
router.get('/check', checkPromotion);
router.post('/', authenticate, authorize('admin'), createPromotion);
router.put('/:id', authenticate, authorize('admin'), updatePromotion);
router.delete('/:id', authenticate, authorize('admin'), deletePromotion);

export default router;
