import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../middleware/auth';
import { 
  getLedgerOverview, 
  getTransactionHistory, 
  exportLedgerToExcel 
} from '../controllers/ledger';

const router = Router();

console.log('Ledger routes loaded');
router.use(authenticate);
router.use(authorizeAdmin);
router.get('/overview', getLedgerOverview);
router.get('/transactions', getTransactionHistory);
router.get('/export', exportLedgerToExcel);

export default router;
