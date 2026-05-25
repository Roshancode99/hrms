import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../middleware/auth';
import { 
  getSalaryStructures, 
  createSalaryStructure, 
  updateSalaryStructure,
  getSalaryStructure,
  calculateMonthlySalary,
  bulkCalculateSalaries,
  getSalaryRecords,
 
  

} from '../controllers/accounts';

const router = Router();

console.log('Accounts routes loaded');
router.get('/salary-structures', authenticate, authorizeAdmin, getSalaryStructures);
router.get('/salary-structures/:employeeId', authenticate, authorizeAdmin, getSalaryStructure);
router.post('/salary-structures', authenticate, authorizeAdmin, createSalaryStructure);
router.put('/salary-structures/:id', authenticate, authorizeAdmin, updateSalaryStructure);




router.post('/calculate-salary', authenticate, authorizeAdmin, calculateMonthlySalary);
router.post('/bulk-calculate-salaries', authenticate, authorizeAdmin, bulkCalculateSalaries);
router.get('/salary-records', authenticate, authorizeAdmin, getSalaryRecords);





export default router;
