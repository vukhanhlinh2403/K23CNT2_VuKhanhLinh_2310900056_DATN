import {Router} from 'express';
import {createPayment,listPayments,refundPayment} from '../controllers/vklpayment.controller';
import {authenticate,authorize} from '../middlewares/vklauth.middleware';
const router=Router();
router.post('/',authenticate,createPayment);
router.get('/',authenticate,authorize('admin'),listPayments);
router.patch('/:id/refund',authenticate,authorize('admin'),refundPayment);
export default router;
