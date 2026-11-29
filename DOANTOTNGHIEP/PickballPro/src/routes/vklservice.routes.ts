import { Router } from 'express';
import {
  listServices,
  createService,
  updateService,
  deleteService,
  listConsultations,
  createConsultation,
  updateConsultation
} from '../controllers/vklservice.controller';
import { authenticate, authorize } from '../middlewares/vklauth.middleware';

const router = Router();
router.get('/', listServices);
router.post('/', authenticate, authorize('admin'), createService);
router.put('/:id', authenticate, authorize('admin'), updateService);
router.delete('/:id', authenticate, authorize('admin'), deleteService);

export const consultationRouter = Router();
consultationRouter.post('/', createConsultation);
consultationRouter.get('/', authenticate, authorize('admin'), listConsultations);
consultationRouter.patch('/:id', authenticate, authorize('admin'), updateConsultation);

export default router;
