import {Router} from 'express';
import {overview} from '../controllers/vkldashboard.controller';
import {authenticate,authorize} from '../middlewares/vklauth.middleware';
const router=Router();
router.get('/overview',authenticate,authorize('admin'),overview);
export default router;
