import {Router} from 'express';
import {listUsers,changeUserStatus} from '../controllers/vkluser.controller';
import {authenticate,authorize} from '../middlewares/vklauth.middleware';
const router=Router();
router.use(authenticate,authorize('admin'));
router.get('/',listUsers);
router.patch('/:id/status',changeUserStatus);
export default router;
