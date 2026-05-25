import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import ExcelJS from 'exceljs';

const prisma = new PrismaClient();

// Types for better type safety
interface LedgerFilters {
  year?: string;
  month?: string;
  employeeId?: string;
  type?: string;
  page?: string;
  limit?: string;
}

// Get comprehensive ledger overview
export const getLedgerOverview = async (req: Request, res: Response): Promise<void> => {
  try {
    const { year, month, employeeId }: LedgerFilters = req.query;
    const currentYear: number = year ? parseInt(year) : new Date().getFullYear();
    const currentMonth: number | null = month ? parseInt(month) : null;

    console.log('Fetching ledger overview for:', { currentYear, currentMonth, employeeId });

    // Build filters
    const dateFilters: any = {
      year: currentYear,
      ...(currentMonth && { month: currentMonth })
    };

    const employeeFilter: any = employeeId ? { employeeId } : {};

    // 1. Payroll Summary
    const payrollSheets = await prisma.payrollSheet.findMany({
      where: dateFilters,
      include: {
        payrollEntries: {
          where: employeeFilter,
          include: {
            employee: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        }
      }
    });

    // 2. Reimbursement Summary
    const reimbursements = await prisma.reimbursement.findMany({
      where: {
        ...employeeFilter,
        ...(currentMonth 
          ? { 
              OR: [
                { payrollMonth: currentMonth, payrollYear: currentYear },
                { 
                  claimDate: {
                    gte: new Date(currentYear, currentMonth - 1, 1),
                    lt: new Date(currentYear, currentMonth, 1)
                  }
                }
              ]
            }
          : { 
              OR: [
                { payrollYear: currentYear },
                {
                  claimDate: {
                    gte: new Date(currentYear, 0, 1),
                    lt: new Date(currentYear + 1, 0, 1)
                  }
                }
              ]
            }
        )
      },
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    // 3. Expense Summary
    const expenses = await prisma.expense.findMany({
      where: {
        ...employeeFilter,
        expenseDate: {
          gte: new Date(currentYear, currentMonth ? currentMonth - 1 : 0, 1),
          lt: new Date(currentYear, currentMonth ? currentMonth : 12, 1)
        }
      },
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    // Calculate summaries
    const ledgerSummary = calculateLedgerSummary(payrollSheets, reimbursements, expenses);
    const monthlyBreakdown = getMonthlyBreakdown(payrollSheets, reimbursements, expenses, currentYear);
    const categoryBreakdown = getCategoryBreakdown(reimbursements, expenses);
    const employeeBreakdown = getEmployeeBreakdown(payrollSheets, reimbursements, expenses);

    res.json({
      summary: ledgerSummary,
      monthlyBreakdown,
      categoryBreakdown,
      employeeBreakdown,
      transactions: {
        payroll: payrollSheets,
        reimbursements,
        expenses
      }
    });

  } catch (error) {
    console.error('Error fetching ledger overview:', error);
    res.status(500).json({ message: 'Failed to fetch ledger overview'});
  }
};

// Get detailed transaction history
export const getTransactionHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { year, month, type, employeeId, page = '1', limit = '50' }: LedgerFilters = req.query;
    const offset: number = (parseInt(page) - 1) * parseInt(limit);

    console.log('Fetching transaction history:', { year, month, type, employeeId, page, limit });

    let transactions: any[] = [];

    if (!type || type === 'payroll') {
      const payrollData = await prisma.payrollEntry.findMany({
        where: {
          payrollSheet: {
            year: year ? parseInt(year) : undefined,
            month: month ? parseInt(month) : undefined
          },
          ...(employeeId && { employeeId })
        },
        include: {
          employee: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          payrollSheet: true
        },
        skip: offset,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' }
      });

      transactions.push(...payrollData.map(entry => ({
        id: entry.id,
        type: 'payroll',
        date: entry.payrollSheet!.generatedAt,
        employeeName: entry.employeeName,
        description: `Salary - ${entry.payrollSheet!.title}`,
        amount: entry.netSalary,
        status: entry.paymentStatus,
        category: 'Salary',
        reference: entry.paymentReference || undefined
      })));
    }

    if (!type || type === 'reimbursement') {
      const reimbursementData = await prisma.reimbursement.findMany({
        where: {
          ...(year && { 
            claimDate: {
              gte: new Date(parseInt(year), 0, 1),
              lt: new Date(parseInt(year) + 1, 0, 1)
            }
          }),
          ...(month && {
            claimDate: {
              gte: new Date(parseInt(year || new Date().getFullYear().toString()), parseInt(month) - 1, 1),
              lt: new Date(parseInt(year || new Date().getFullYear().toString()), parseInt(month), 1)
            }
          }),
          ...(employeeId && { employeeId })
        },
        include: {
          employee: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        },
        skip: offset,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' }
      });

      transactions.push(...reimbursementData.map(reimb => ({
        id: reimb.id,
        type: 'reimbursement',
        date: reimb.claimDate,
        employeeName: reimb.employee.name,
        description: reimb.description,
        amount: reimb.amount,
        status: reimb.status,
        category: reimb.category,
        reference: reimb.paymentReference || undefined
      })));
    }

    if (!type || type === 'expense') {
      const expenseData = await prisma.expense.findMany({
        where: {
          ...(year && { 
            expenseDate: {
              gte: new Date(parseInt(year), 0, 1),
              lt: new Date(parseInt(year) + 1, 0, 1)
            }
          }),
          ...(month && {
            expenseDate: {
              gte: new Date(parseInt(year || new Date().getFullYear().toString()), parseInt(month) - 1, 1),
              lt: new Date(parseInt(year || new Date().getFullYear().toString()), parseInt(month), 1)
            }
          }),
          ...(employeeId && { employeeId })
        },
        include: {
          employee: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        },
        skip: offset,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' }
      });

      transactions.push(...expenseData.map(expense => ({
        id: expense.id,
        type: 'expense',
        date: expense.expenseDate,
        employeeName: expense.employee.name,
        description: expense.title || expense.description || 'Expense',
        amount: expense.amount,
        status: expense.status,
        category: expense.category,
        reference: undefined
      })));
    }

    // Sort by date descending
    transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    res.json({
      transactions: transactions.slice(0, parseInt(limit)),
      hasMore: transactions.length > parseInt(limit)
    });

  } catch (error) {
    console.error('Error fetching transaction history:', error);
    res.status(500).json({ message: 'Failed to fetch transaction history'});
  }
};

// Export to Excel
export const exportLedgerToExcel = async (req: Request, res: Response): Promise<void> => {
  try {
    const { year, month }: LedgerFilters = req.query;
    
    console.log('Exporting ledger to Excel:', { year, month });

    const workbook = new ExcelJS.Workbook();
    
    // Summary Sheet
    const summarySheet = workbook.addWorksheet('Summary');
    summarySheet.columns = [
      { header: 'Metric', key: 'metric', width: 25 },
      { header: 'Amount (₹)', key: 'amount', width: 15 }
    ];
    
    // Fetch actual data for export
    const currentYear = year ? parseInt(year) : new Date().getFullYear();
    
    // Get summary data (simplified for now)
    summarySheet.addRows([
      { metric: 'Total Payroll', amount: 0 },
      { metric: 'Total Reimbursements', amount: 0 },
      { metric: 'Pending Reimbursements', amount: 0 },
      { metric: 'Total Expenses', amount: 0 },
      { metric: 'Total Outflow', amount: 0 }
    ]);
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="ledger-${year || 'all'}-${new Date().toISOString().split('T')[0]}.xlsx"`);
    
    await workbook.xlsx.write(res);
    res.end();
    
  } catch (error) {
    console.error('Error exporting ledger:', error);
    res.status(500).json({ message: 'Failed to export ledger' });
  }
};

// Helper Functions
const calculateLedgerSummary = (payrollSheets: any[], reimbursements: any[], expenses: any[]) => {
  const totalPayroll = payrollSheets.reduce((sum, sheet) => sum + sheet.totalNetSalary, 0);
  const totalReimbursements = reimbursements
    .filter(r => r.status === 'PAID')
    .reduce((sum, r) => sum + r.amount, 0);
  const pendingReimbursements = reimbursements
    .filter(r => ['PENDING', 'APPROVED'].includes(r.status))
    .reduce((sum, r) => sum + r.amount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  return {
    totalPayroll,
    totalReimbursements,
    pendingReimbursements,
    totalExpenses,
    totalOutflow: totalPayroll + totalReimbursements,
    netCashFlow: -(totalPayroll + totalReimbursements)
  };
};

const getMonthlyBreakdown = (payrollSheets: any[], reimbursements: any[], expenses: any[], year: number) => {
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  
  return months.map(month => {
    const monthPayroll = payrollSheets
      .filter(sheet => sheet.month === month)
      .reduce((sum, sheet) => sum + sheet.totalNetSalary, 0);
    
    const monthReimbursements = reimbursements
      .filter(r => r.status === 'PAID' && (
        (r.payrollMonth === month && r.payrollYear === year) ||
        (new Date(r.claimDate).getMonth() + 1 === month && new Date(r.claimDate).getFullYear() === year)
      ))
      .reduce((sum, r) => sum + r.amount, 0);
    
    const monthExpenses = expenses
      .filter(e => new Date(e.expenseDate).getMonth() + 1 === month)
      .reduce((sum, e) => sum + e.amount, 0);

    return {
      month,
      payroll: monthPayroll,
      reimbursements: monthReimbursements,
      expenses: monthExpenses,
      total: monthPayroll + monthReimbursements
    };
  });
};

const getCategoryBreakdown = (reimbursements: any[], expenses: any[]) => {
  const categories: Record<string, { reimbursements: number; expenses: number }> = {};
  
  reimbursements.forEach(r => {
    if (!categories[r.category]) {
      categories[r.category] = { reimbursements: 0, expenses: 0 };
    }
    categories[r.category].reimbursements += r.amount;
  });
  
  expenses.forEach(e => {
    if (!categories[e.category]) {
      categories[e.category] = { reimbursements: 0, expenses: 0 };
    }
    categories[e.category].expenses += e.amount;
  });
  
  return Object.entries(categories).map(([category, amounts]) => ({
    category,
    ...amounts,
    total: amounts.reimbursements + amounts.expenses
  }));
};

const getEmployeeBreakdown = (payrollSheets: any[], reimbursements: any[], expenses: any[]) => {
  const employees: Record<string, any> = {};
  
  payrollSheets.forEach(sheet => {
    sheet.payrollEntries.forEach((entry: any) => {
      if (!employees[entry.employeeId]) {
        employees[entry.employeeId] = {
          id: entry.employeeId,
          name: entry.employeeName,
          salary: 0,
          reimbursements: 0,
          expenses: 0
        };
      }
      employees[entry.employeeId].salary += entry.netSalary;
    });
  });
  
  reimbursements.forEach(r => {
    if (!employees[r.employeeId]) {
      employees[r.employeeId] = {
        id: r.employeeId,
        name: r.employee.name,
        salary: 0,
        reimbursements: 0,
        expenses: 0
      };
    }
    if (r.status === 'PAID') {
      employees[r.employeeId].reimbursements += r.amount;
    }
  });
  
  expenses.forEach(e => {
    if (!employees[e.employeeId]) {
      employees[e.employeeId] = {
        id: e.employeeId,
        name: e.employee.name,
        salary: 0,
        reimbursements: 0,
        expenses: 0
      };
    }
    employees[e.employeeId].expenses += e.amount;
  });
  
  return Object.values(employees).map(emp => ({
    ...emp,
    total: emp.salary + emp.reimbursements
  }));
};
