import {Router} from 'express';
import {login,register,me} from '../controllers/vklauth.controller';
import {authenticate} from '../middlewares/vklauth.middleware';
const router=Router();
router.post('/register',register);
router.post('/login',login);
router.get('/me',authenticate,me);
export default router;
