export interface LedgerSummary {
  totalPayroll: number;
  totalReimbursements: number;
  pendingReimbursements: number;
  totalExpenses: number;
  totalOutflow: number;
  netCashFlow: number;
}

export interface MonthlyBreakdown {
  month: number;
  payroll: number;
  reimbursements: number;
  expenses: number;
  total: number;
}

export interface CategoryBreakdown {
  category: string;
  reimbursements: number;
  expenses: number;
  total: number;
}

export interface EmployeeBreakdown {
  id: string;
  name: string;
  salary: number;
  reimbursements: number;
  expenses: number;
  total: number;
}

export interface LedgerData {
  summary: LedgerSummary;
  monthlyBreakdown: MonthlyBreakdown[];
  categoryBreakdown: CategoryBreakdown[];
  employeeBreakdown: EmployeeBreakdown[];
}

export interface Transaction {
  id: string;
  type: 'payroll' | 'reimbursement' | 'expense';
  date: string;
  employeeName: string;
  description: string;
  amount: number;
  status: string;
  category: string;
  reference?: string;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
}

export type ViewType = 'overview' | 'transactions';
export type SortBy = 'date' | 'amount' | 'employee';
export type SortOrder = 'asc' | 'desc';
