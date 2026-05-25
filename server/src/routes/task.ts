import { Router } from 'express';
import { getEmployees, assignTask, getTasks, submitTaskResponse, getAllTasks, updateTask, updateTaskStatus, deleteTask } from '../controllers/task';
import { authenticate, authorizeAdmin } from '../middleware/auth';

const router = Router();

// Admin Routes
router.get('/employees', authenticate, authorizeAdmin, getEmployees);
router.post('/assign', authenticate, authorizeAdmin, assignTask);
router.get('/admin', authenticate, authorizeAdmin, getAllTasks);
router.patch('/:id', authenticate, updateTask);
router.delete('/:id', authenticate, authorizeAdmin, deleteTask); 

// Employee Routes
router.get('/', authenticate, getTasks);
router.post('/submit', authenticate, submitTaskResponse);
// router.patch('/statusUpdate', () => {
//   authenticate, 
// }); 

export default router;