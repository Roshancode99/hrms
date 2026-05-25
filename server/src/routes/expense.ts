// // routes/expense.ts
// import { Router } from 'express';
// import { authenticate } from '../middleware/auth';
// import {
//   createExpense,
//   getExpenses,
//   updateExpense,
//   deleteExpense,
//   updateExpenseStatus,
//   submitForReimbursement,
//   getDashboardStats,
//   generateReport,
//   upload
// } from '../controllers/expense';

// const router = Router();

// // All routes require authentication
// router.get('/dashboard', authenticate, getDashboardStats);
// router.get('/report', authenticate, generateReport);
// router.get('/', authenticate, getExpenses);
// router.post('/', authenticate, upload.single('receipt'), createExpense);
// router.put('/:id', authenticate, upload.single('receipt'), updateExpense);
// router.delete('/:id', authenticate, deleteExpense);
// router.patch('/:id/status', authenticate, updateExpenseStatus);
// router.post('/submit-reimbursement', authenticate, submitForReimbursement);

// export default router;
import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../middleware/auth';
import { 
  // Existing employee routes
  createExpense, 
  getExpenses, 
  updateExpense, 
  deleteExpense,
  getDashboardStats,
  submitForReimbursement,
  updateExpenseStatus,
  generateReport,
  
  // New admin routes
  getAllCompanyExpenses,
  getAdminDashboardStats,
  updateExpenseStatusAdmin,
  bulkUpdateExpenseStatus,
  generateAdminReport,
  exportExpensesToExcel,
  upload
} from '../controllers/expense';

const router = Router();

// Employee routes (existing)
router.get('/', authenticate, getExpenses);
// router.post('/', authenticate, createExpense);
router.post('/', authenticate, upload.single('receipt'), createExpense);
router.put('/:id', authenticate, updateExpense);
router.delete('/:id', authenticate, deleteExpense);
router.get('/dashboard', authenticate, getDashboardStats);
router.patch('/:id/status', authenticate, updateExpenseStatus);
router.post('/submit-reimbursement', authenticate, submitForReimbursement);
router.get('/report', authenticate, generateReport);

// Admin routes (new)
router.get('/admin/all', authenticate, authorizeAdmin, getAllCompanyExpenses);
router.get('/admin/dashboard', authenticate, authorizeAdmin, getAdminDashboardStats);
router.patch('/admin/:id/status', authenticate, authorizeAdmin, updateExpenseStatusAdmin);
router.patch('/admin/bulk-status', authenticate, authorizeAdmin, bulkUpdateExpenseStatus);
router.get('/admin/report', authenticate, authorizeAdmin, generateAdminReport);
router.get('/admin/export', authenticate, authorizeAdmin, exportExpensesToExcel);

export default router;
