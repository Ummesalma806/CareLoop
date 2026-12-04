import { Router } from 'express';
import { register, registerInstitute, login, me } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.post('/register', register);
router.post('/register-institute', registerInstitute);
router.post('/login', login);
router.get('/me', protect, me);
export default router;
