import { Router } from 'express';
import { login, register, massRegister } from '../controllers/auth';
import { authenticate, authorizeAdmin } from '../middleware/auth';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/mass-register', authenticate, authorizeAdmin, massRegister);

export default router;