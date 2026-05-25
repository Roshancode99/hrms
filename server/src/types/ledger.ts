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

export interface LedgerOverviewData {
  summary: LedgerSummary;
  monthlyBreakdown: MonthlyBreakdown[];
  categoryBreakdown: CategoryBreakdown[];
  employeeBreakdown: EmployeeBreakdown[];
  transactions: {
    payroll: any[];
    reimbursements: any[];
    expenses: any[];
  };
}

export interface TransactionItem {
  id: string;
  type: 'payroll' | 'reimbursement' | 'expense';
  date: Date;
  employeeName: string;
  description: string;
  amount: number;
  status: string;
  category: string;
  reference?: string;
}

export interface LedgerFilters {
  year?: number;
  month?: number;
  employeeId?: string;
  type?: string;
  page?: number;
  limit?: number;
}
