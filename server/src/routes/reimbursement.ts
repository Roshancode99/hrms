// routes/reimbursement.ts (Updated - Remove category routes)
import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../middleware/auth';
import {
  submitReimbursement,
  getReimbursements,
  reviewReimbursement,
  bulkReviewReimbursements,
  addToNextPayroll,
  getDashboardStats,
  upload
} from '../controllers/reimbursement';

const router = Router();

// Public routes (authenticated users)
router.get('/dashboard', authenticate, getDashboardStats);
router.get('/', authenticate, getReimbursements);
router.post('/', authenticate, upload.single('receipt'), submitReimbursement);

// Admin/Accounts routes
router.put('/:id/review', authenticate, authorizeAdmin, reviewReimbursement);
router.put('/bulk-review', authenticate, authorizeAdmin, bulkReviewReimbursements);
router.post('/add-to-payroll', authenticate, authorizeAdmin, addToNextPayroll);

export default router;
