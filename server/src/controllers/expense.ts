import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const prisma = new PrismaClient();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads/expense-receipts');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'expense-' + uniqueSuffix + path.extname(file.originalname));
  }
});

export const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images (JPEG, PNG) and PDF files are allowed'));
    }
  }
});

export const createExpense = async (req: Request, res: Response) => {
  try {
    const { category, title, description, amount, expenseDate, location } = req.body;
    const user = (req as any).user;
    
    if (!category || !title || !amount) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    
    const expense = await prisma.expense.create({
      data: {
        employeeId: user.id,
        email: user.email,
        name: user.name,
        category,
        title,
        description: description || null,
        amount: parseFloat(amount),
        expenseDate: new Date(expenseDate),
        location: location || null,
        receiptUrl: req.file ? `/uploads/expense-receipts/${req.file.filename}` : null,
        status: 'DRAFT'
      },
      include: {
        employee: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    res.status(201).json({
      message: 'Expense created successfully',
      expense
    });
  } catch (error) {
    console.error('Error creating expense:', error);
    res.status(500).json({ message: 'Failed to create expense' });
  }
};

export const getExpenses = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { category, status, startDate, endDate, page = 1, limit = 50 } = req.query;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    
    let whereClause: any = {
      employeeId: user.id
    };
    
    if (category && category !== 'ALL') whereClause.category = category;
    if (status && status !== 'ALL') whereClause.status = status;
    if (startDate) whereClause.expenseDate = { ...whereClause.expenseDate, gte: new Date(startDate as string) };
    if (endDate) whereClause.expenseDate = { ...whereClause.expenseDate, lte: new Date(endDate as string) };

    const [expenses, total] = await Promise.all([
      prisma.expense.findMany({
        where: whereClause,
        orderBy: { expenseDate: 'desc' },
        skip,
        take: parseInt(limit as string)
      }),
      prisma.expense.count({ where: whereClause })
    ]);

    res.json({
      expenses,
      pagination: {
        total,
        pages: Math.ceil(total / parseInt(limit as string)),
        currentPage: parseInt(page as string)
      }
    });
  } catch (error) {
    console.error('Error fetching expenses:', error);
    res.status(500).json({ message: 'Failed to fetch expenses' });
  }
};

export const updateExpense = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { category, title, description, amount, expenseDate, location } = req.body;
    const user = (req as any).user;

    const existingExpense = await prisma.expense.findFirst({
      where: { id, employeeId: user.id }
    });

    if (!existingExpense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    if (existingExpense.status !== 'DRAFT') {
      return res.status(400).json({ message: 'Only draft expenses can be edited' });
    }

    const updateData: any = {
      category,
      title,
      description: description || null,
      amount: parseFloat(amount),
      expenseDate: new Date(expenseDate),
      location: location || null,
      updatedAt: new Date()
    };

    if (req.file) {
      updateData.receiptUrl = `/uploads/expense-receipts/${req.file.filename}`;
    }

    const expense = await prisma.expense.update({
      where: { id },
      data: updateData
    });

    res.json({
      message: 'Expense updated successfully',
      expense
    });
  } catch (error) {
    console.error('Error updating expense:', error);
    res.status(500).json({ message: 'Failed to update expense' });
  }
};

export const deleteExpense = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const user = (req as any).user;

    const expense = await prisma.expense.findFirst({
      where: { id, employeeId: user.id }
    });

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    if (expense.reimbursementSubmitted) {
      return res.status(400).json({ message: 'Cannot delete expense that has been submitted for reimbursement' });
    }

    await prisma.expense.delete({ where: { id } });

    res.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    console.error('Error deleting expense:', error);
    res.status(500).json({ message: 'Failed to delete expense' });
  }
};

export const updateExpenseStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const user = (req as any).user;

    if (!['DRAFT', 'RECORDED', 'SUBMITTED', 'ARCHIVED'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const expense = await prisma.expense.findFirst({
      where: { id, employeeId: user.id }
    });

    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    await prisma.expense.update({
      where: { id },
      data: { status, updatedAt: new Date() }
    });

    res.json({ message: 'Status updated successfully' });
  } catch (error) {
    console.error('Error updating status:', error);
    res.status(500).json({ message: 'Failed to update status' });
  }
};

export const submitForReimbursement = async (req: Request, res: Response) => {
  try {
    const { expenseIds } = req.body;
    const user = (req as any).user;

    if (!expenseIds || expenseIds.length === 0) {
      return res.status(400).json({ message: 'No expenses selected' });
    }

    const expenses = await prisma.expense.findMany({
      where: {
        id: { in: expenseIds },
        employeeId: user.id,
        status: 'RECORDED',
        reimbursementSubmitted: false
      }
    });

    if (expenses.length === 0) {
      return res.status(400).json({ message: 'No valid expenses found for reimbursement submission' });
    }

    const categoryGroups = expenses.reduce((acc, expense) => {
      if (!acc[expense.category]) {
        acc[expense.category] = [];
      }
      acc[expense.category].push(expense);
      return acc;
    }, {} as any);

    const createdReimbursements = [];
    for (const [category, categoryExpenses] of Object.entries(categoryGroups) as any) {
      const totalAmount = categoryExpenses.reduce((sum: number, exp: any) => sum + exp.amount, 0);
      const description = `Reimbursement for ${categoryExpenses.length} ${category.toLowerCase()} expenses: ${categoryExpenses.map((exp: any) => exp.title).join(', ')}`;

      const reimbursement = await prisma.reimbursement.create({
        data: {
          employeeId: user.id,
          category,
          description,
          amount: totalAmount,
          status: 'PENDING'
        }
      });

      createdReimbursements.push(reimbursement);

      await prisma.expense.updateMany({
        where: {
          id: { in: categoryExpenses.map((exp: any) => exp.id) }
        },
        data: {
          reimbursementSubmitted: true,
          reimbursementId: reimbursement.id,
          status: 'SUBMITTED',
          updatedAt: new Date()
        }
      });
    }

    res.json({
      message: `${expenses.length} expenses submitted for reimbursement successfully`,
      count: expenses.length,
      reimbursements: createdReimbursements
    });
  } catch (error) {
    console.error('Error submitting for reimbursement:', error);
    res.status(500).json({ message: 'Failed to submit for reimbursement' });
  }
};

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const whereClause = { employeeId: user.id };

    const currentMonth = new Date();
    currentMonth.setDate(1);
    currentMonth.setHours(0, 0, 0, 0);

    const [
      totalExpenses,
      totalAmount,
      thisMonthExpenses,
      thisMonthAmount,
      pendingReimbursements,
      categoryStats
    ] = await Promise.all([
      prisma.expense.count({ where: whereClause }),
      prisma.expense.aggregate({
        where: whereClause,
        _sum: { amount: true }
      }),
      prisma.expense.count({
        where: { ...whereClause, expenseDate: { gte: currentMonth } }
      }),
      prisma.expense.aggregate({
        where: { ...whereClause, expenseDate: { gte: currentMonth } },
        _sum: { amount: true }
      }),
      prisma.expense.count({
        where: { ...whereClause, reimbursementSubmitted: true, status: 'SUBMITTED' }
      }),
      prisma.expense.groupBy({
        by: ['category'],
        where: whereClause,
        _sum: { amount: true },
        _count: true
      })
    ]);

    const categoryBreakdown = categoryStats.map(stat => ({
      category: stat.category,
      amount: stat._sum.amount || 0,
      count: stat._count
    }));

    res.json({
      totalExpenses,
      totalAmount: totalAmount._sum.amount || 0,
      thisMonthExpenses,
      thisMonthAmount: thisMonthAmount._sum.amount || 0,
      pendingReimbursements,
      categoryBreakdown
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ message: 'Failed to fetch dashboard statistics' });
  }
};

export const generateReport = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { period } = req.query;

    let startDate: Date;
    const endDate = new Date();

    switch (period) {
      case 'current-month':
        startDate = new Date();
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'last-month':
        startDate = new Date();
        startDate.setMonth(startDate.getMonth() - 1);
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        endDate.setDate(0);
        endDate.setHours(23, 59, 59, 999);
        break;
      case 'last-3-months':
        startDate = new Date();
        startDate.setMonth(startDate.getMonth() - 3);
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'current-year':
        startDate = new Date();
        startDate.setMonth(0);
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        break;
      default:
        startDate = new Date();
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
    }

    const whereClause = {
      employeeId: user.id,
      expenseDate: {
        gte: startDate,
        lte: endDate
      }
    };

    const [
      expenses,
      totalAmount,
      categoryStats
    ] = await Promise.all([
      prisma.expense.findMany({
        where: whereClause,
        orderBy: { expenseDate: 'desc' }
      }),
      prisma.expense.aggregate({
        where: whereClause,
        _sum: { amount: true }
      }),
      prisma.expense.groupBy({
        by: ['category'],
        where: whereClause,
        _sum: { amount: true },
        _count: true
      })
    ]);

    const totalAmountValue = totalAmount._sum.amount || 0;
    const categoryBreakdown = categoryStats.map(stat => ({
      category: stat.category,
      amount: stat._sum.amount || 0,
      count: stat._count,
      percentage: totalAmountValue > 0 ? Math.round(((stat._sum.amount || 0) / totalAmountValue) * 100) : 0
    }));

    res.json({
      period,
      startDate,
      endDate,
      totalExpenses: expenses.length,
      totalAmount: totalAmountValue,
      averageExpense: expenses.length > 0 ? Math.round(totalAmountValue / expenses.length) : 0,
      categoryBreakdown,
      expenses
    });
  } catch (error) {
    console.error('Error generating report:', error);
    res.status(500).json({ message: 'Failed to generate report' });
  }
};







export const getAllCompanyExpenses = async (req: Request, res: Response): Promise<void> => {
  try {
    const expenses = await prisma.expense.findMany({
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ expenses });
  } catch (error) {
    console.error('Error fetching company expenses:', error);
    res.status(500).json({ message: 'Failed to fetch company expenses' });
  }
};

export const getAdminDashboardStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const expenses = await prisma.expense.findMany({
      include: {
        employee: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    const totalExpenses = expenses.length;
    const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    
    const thisMonthExpenses = expenses.filter(exp => {
      const expDate = new Date(exp.expenseDate);
      return expDate.getMonth() === currentMonth && expDate.getFullYear() === currentYear;
    });

    const thisMonthAmount = thisMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const pendingReimbursements = expenses.filter(exp => 
      exp.status === 'SUBMITTED' && !exp.reimbursementSubmitted
    ).length;

    // Enhanced category breakdown with employee details
    const categoryMap: Record<string, {
      amount: number;
      count: number;
      expenses: Array<{
        id: string;
        title: string;
        amount: number;
        employeeName: string;
        employeeEmail: string;
        expenseDate: string;
      }>;
    }> = {};

    expenses.forEach(expense => {
      if (!categoryMap[expense.category]) {
        categoryMap[expense.category] = {
          amount: 0,
          count: 0,
          expenses: []
        };
      }
      
      categoryMap[expense.category].amount += expense.amount;
      categoryMap[expense.category].count += 1;
      categoryMap[expense.category].expenses.push({
        id: expense.id,
        title: expense.title,
        amount: expense.amount,
        employeeName: expense.employee.name,
        employeeEmail: expense.employee.email,
        expenseDate: expense.expenseDate.toISOString()
      });
    });

    const categoryBreakdown = Object.entries(categoryMap).map(([category, data]) => ({
      category,
      amount: data.amount,
      count: data.count,
      expenses: data.expenses.sort((a, b) => b.amount - a.amount)
    }));

    // Employee breakdown
    const employeeMap: Record<string, {
      employeeId: string;
      employeeName: string;
      totalExpenses: number;
      totalAmount: number;
      categories: Set<string>;
    }> = {};

    expenses.forEach(expense => {
      if (!employeeMap[expense.employeeId]) {
        employeeMap[expense.employeeId] = {
          employeeId: expense.employeeId,
          employeeName: expense.employee.name,
          totalExpenses: 0,
          totalAmount: 0,
          categories: new Set()
        };
      }
      
      employeeMap[expense.employeeId].totalExpenses += 1;
      employeeMap[expense.employeeId].totalAmount += expense.amount;
      employeeMap[expense.employeeId].categories.add(expense.category);
    });

    const employeeBreakdown = Object.values(employeeMap).map(emp => ({
      ...emp,
      categories: Array.from(emp.categories)
    }));

    res.json({
      totalExpenses,
      totalAmount,
      thisMonthExpenses: thisMonthExpenses.length,
      thisMonthAmount,
      pendingReimbursements,
      categoryBreakdown: categoryBreakdown.sort((a, b) => b.amount - a.amount),
      employeeBreakdown: employeeBreakdown.sort((a, b) => b.totalAmount - a.totalAmount)
    });

  } catch (error) {
    console.error('Error fetching admin dashboard stats:', error);
    res.status(500).json({ message: 'Failed to fetch admin dashboard stats' });
  }
};

export const updateExpenseStatusAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    const expense = await prisma.expense.update({
      where: { id },
      data: { 
        status,
        updatedAt: new Date()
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

    res.json({ 
      message: `Expense status updated to ${status}`,
      expense 
    });
  } catch (error) {
    console.error('Error updating expense status:', error);
    res.status(500).json({ message: 'Failed to update expense status' });
  }
};

export const bulkUpdateExpenseStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { expenseIds, status } = req.body;

    await prisma.expense.updateMany({
      where: {
        id: { in: expenseIds }
      },
      data: {
        status,
        updatedAt: new Date()
      }
    });

    res.json({ 
      message: `${expenseIds.length} expenses updated to ${status}`,
      count: expenseIds.length 
    });
  } catch (error) {
    console.error('Error bulk updating expenses:', error);
    res.status(500).json({ message: 'Failed to bulk update expenses' });
  }
};

export const generateAdminReport = async (req: Request, res: Response): Promise<void> => {
  try {
    const { period } = req.query;

    // Similar to regular report but with admin-level insights
    // Implementation similar to generateReport but with employee analysis
    
    res.json({
      totalExpenses: 0,
      totalAmount: 0,
      averageExpense: 0,
      activeEmployees: 0,
      employeeAnalysis: [],
      categoryBreakdown: []
    });
  } catch (error) {
    console.error('Error generating admin report:', error);
    res.status(500).json({ message: 'Failed to generate admin report' });
  }
};

export const exportExpensesToExcel = async (req: Request, res: Response): Promise<void> => {
  try {
    // Implementation for Excel export
    // Use ExcelJS to create comprehensive expense report
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="company-expenses.xlsx"');
    
    // Excel generation logic here
    
  } catch (error) {
    console.error('Error exporting expenses:', error);
    res.status(500).json({ message: 'Failed to export expenses' });
  }
};
// controllers/expense.ts

// Add these personal endpoints
export const getMyExpenses = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user;
    
    const expenses = await prisma.expense.findMany({
      where: {
        employeeId: user.id
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ expenses });
  } catch (error) {
    console.error('Error fetching user expenses:', error);
    res.status(500).json({ message: 'Failed to fetch expenses' });
  }
};

export const getMyExpenseStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user;
    
    const expenses = await prisma.expense.findMany({
      where: {
        employeeId: user.id
      }
    });

    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    const totalExpenses = expenses.length;
    const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    
    const thisMonthExpenses = expenses.filter(exp => {
      const expDate = new Date(exp.expenseDate);
      return expDate.getMonth() === currentMonth && expDate.getFullYear() === currentYear;
    });

    const draftExpenses = expenses.filter(exp => exp.status === 'DRAFT').length;
    const recordedExpenses = expenses.filter(exp => exp.status === 'RECORDED' && !exp.reimbursementSubmitted).length;
    const submittedExpenses = expenses.filter(exp => exp.status === 'SUBMITTED' || exp.reimbursementSubmitted).length;
    
    const pendingReimbursementAmount = expenses
      .filter(exp => exp.status === 'SUBMITTED' || exp.reimbursementSubmitted)
      .reduce((sum, exp) => sum + exp.amount, 0);

    res.json({
      totalExpenses,
      totalAmount,
      thisMonthExpenses: thisMonthExpenses.length,
      thisMonthAmount: thisMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0),
      draftExpenses,
      recordedExpenses,
      submittedExpenses,
      pendingReimbursementAmount
    });

  } catch (error) {
    console.error('Error fetching personal expense stats:', error);
    res.status(500).json({ message: 'Failed to fetch expense stats' });
  }
};
