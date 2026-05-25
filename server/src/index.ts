import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import authRoutes from './routes/auth';
import employeeRoutes from './routes/employee';
import leaveRoutes from './routes/leave';
import attendanceRoutes from './routes/attendance';
import reportRoutes from './routes/report';
import taskRoutes from './routes/task';
import { upload } from './middleware/multer';
import accountsRoutes from './routes/accounts';
import payrollRoutes from './routes/payroll';
import path from 'path';
import reimbursementRoutes from './routes/reimbursement';
import expenseRoutes from './routes/expense';
import ledgerRoutes from './routes/ledger';
import tradingRoutes from './routes/trading';


dotenv.config();

const app = express();
const rootDir = path.resolve();

app.use(cors());
app.use(express.json());


app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'ok', 
    message: 'HRMS Server is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/tasks', taskRoutes); 
app.use('/api/accounts', accountsRoutes);
app.use('/api/payroll', payrollRoutes);
app.use('/api/reimbursements', reimbursementRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/ledger', ledgerRoutes);
app.use('/api/trading', tradingRoutes);


app.use(express.static(path.join(rootDir, '../client/dist')));
app.get('*', (req, res) => {
  res.sendFile(path.join(rootDir, '../client/dist/index.html'));
});

const PORT = 5011;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));