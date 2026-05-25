import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../middleware/auth';
import {
  getAttendance,
  punchIn,
  punchOut,
  getAttendanceReport,
  adminMarkAttendance,
} from '../controllers/attendance';

const router = Router();

router.post('/punch-in', authenticate, punchIn);
router.post('/punch-out', authenticate, punchOut);
router.get('/', authenticate, getAttendance);
router.get('/report', authenticate, getAttendanceReport);
router.post('/admin/mark', authenticate, authorizeAdmin, adminMarkAttendance);

export default router;