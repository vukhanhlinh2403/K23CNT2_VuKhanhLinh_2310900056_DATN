import {Router} from 'express';
import {listInvoices} from '../controllers/vklinvoices.controller';
import {authenticate} from '../middlewares/vklauth.middleware';
const router=Router();
router.get('/',authenticate,listInvoices);
export default router;
