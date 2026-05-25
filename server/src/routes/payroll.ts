import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../middleware/auth';
import {
  generatePayrollSheet,
  getPayrollSheets,
  exportPayrollToExcel,
  generateSalarySlips,
  finalizePayroll,
  getSalarySlips,
  downloadSalarySlipPDF,
  emailSalarySlip,
  regeneratePayrollSheet,
  deletePayrollSheet
} from '../controllers/payroll';

const router = Router();

router.post('/generate', authenticate, authorizeAdmin, generatePayrollSheet);
router.get('/sheets', authenticate, authorizeAdmin, getPayrollSheets);
router.get('/export/:id', authenticate, authorizeAdmin, exportPayrollToExcel);
router.post('/salary-slips', authenticate, authorizeAdmin, generateSalarySlips);
router.put('/finalize/:id', authenticate, authorizeAdmin, finalizePayroll)
router.get('/salary-slips', authenticate, authorizeAdmin, getSalarySlips);
  
router.get('/salary-slip-pdf/:id', authenticate, authorizeAdmin, downloadSalarySlipPDF);
router.post('/email-salary-slip/:id', authenticate, authorizeAdmin, emailSalarySlip);
router.put('/regenerate/:id', authenticate, authorizeAdmin, regeneratePayrollSheet);
router.delete('/delete/:id', authenticate, authorizeAdmin, deletePayrollSheet);




export default router;
