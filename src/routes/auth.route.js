import { Router } from 'express';
import { login, register, me, logout, upload } from '../controllers/auth.js';
import { auth } from '../middleware/auth.js';


const router = Router();
router.post('/register',upload.single('image'), register);
router.post('/login', login);
router.get('/me', auth, me);
router.post('/logout', auth, logout);

export default router;